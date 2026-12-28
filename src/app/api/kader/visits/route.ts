/**
 * Endpoint kunjungan Sekali Catat Kader (`GET/POST /api/kader/visits`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2C & 3.3),
 *        docs/context/audit-etika-AI.md (R1 — Z-score WHO dihitung ulang di server, bukan AI),
 *        docs/context/changelog-keputusan.md (ADR-006 — idempotensi clientMutationId).
 */

import { ChildGender, Prisma, StockStatus, UserRole } from "@prisma/client";
import { assertPosyanduScope, requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/security";
import { parseCreateVisitPayload, parseMonthRange } from "@/lib/validators";
import { computeWhoAssessment } from "@/lib/whoCalculator";

// Versi standar WHO aktif yang direkam pada setiap kunjungan
const WHO_VERSION = "Permenkes-2-2020/WHO-2006";

// Mengambil riwayat kunjungan pada Posyandu milik Kader (filter opsional childId & month)
export async function GET(request: Request): Promise<Response> {
  const guard = await requireRole(request, [UserRole.KADER]);
  if (!guard.ok) return guard.response;

  try {
    // Membaca filter opsional dari URL
    const { searchParams } = new URL(request.url);
    const childId = searchParams.get("childId")?.trim() || undefined;
    const monthCheck = parseMonthRange(searchParams.get("month"));
    if (!monthCheck.ok) {
      return jsonError(monthCheck.error, 400);
    }

    const posyanduId = guard.user.posyanduId!;

    // Query riwayat kunjungan hanya pada Posyandu milik Kader
    const visits = await prisma.visit.findMany({
      where: {
        posyanduId,
        ...(childId ? { childId } : {}),
        ...(monthCheck.data
          ? {
              visitDate: {
                gte: monthCheck.data.start,
                lt: monthCheck.data.end,
              },
            }
          : {}),
      },
      orderBy: { visitDate: "desc" },
      include: {
        child: {
          select: {
            id: true,
            kmsCode: true,
            fullName: true,
            maskedName: true,
            gender: true,
          },
        },
      },
    });

    return jsonOk({ data: visits });
  } catch {
    return jsonError("Gagal memuat riwayat kunjungan.", 500);
  }
}

// Menyimpan kunjungan Sekali Catat dengan kalkulasi Z-score WHO di server & idempotensi offline queue
export async function POST(request: Request): Promise<Response> {
  const guard = await requireRole(request, [UserRole.KADER]);
  if (!guard.ok) return guard.response;

  // Menyimpan clientMutationId di luar try agar dapat dipakai menangani race condition P2002
  let parsedMutationId: string | null = null;

  try {
    // Validasi payload kunjungan termasuk batas wajar antropometri
    const body = await request.json().catch(() => null);
    const parsed = parseCreateVisitPayload(body);
    if (!parsed.ok) {
      return jsonError(parsed.error, 400);
    }
    parsedMutationId = parsed.data.clientMutationId;

    const posyanduId = guard.user.posyanduId!;

    // Idempotensi sinkronisasi antrean offline: jika clientMutationId sudah ada, kembalikan data eksisting
    if (parsed.data.clientMutationId) {
      const existing = await prisma.visit.findUnique({
        where: { clientMutationId: parsed.data.clientMutationId },
      });
      if (existing) {
        const scopeError = assertPosyanduScope(guard.user, existing.posyanduId);
        if (scopeError) return scopeError;
        return jsonOk({ data: existing, idempotent: true }, 200);
      }
    }

    // Pastikan balita ada dan termasuk dalam Posyandu milik Kader
    const child = await prisma.child.findUnique({
      where: { id: parsed.data.childId },
      select: { id: true, posyanduId: true, gender: true },
    });
    if (!child) {
      return jsonError("Data balita tidak ditemukan.", 404);
    }
    const scopeError = assertPosyanduScope(guard.user, child.posyanduId);
    if (scopeError) return scopeError;

    // Hitung ulang Z-score WHO secara deterministik di server (tidak mempercayai Z-score dari klien)
    const whoGender = child.gender === ChildGender.L ? "Laki-laki" : "Perempuan";
    const who = computeWhoAssessment({
      ageMonths: parsed.data.ageMonths,
      gender: whoGender,
      bb: parsed.data.weightKg,
      tb: parsed.data.heightCm,
    });

    // Simpan kunjungan & kurangi stok Posyandu yang cocok secara atomik
    const createdVisit = await prisma.$transaction(async (tx) => {
      const visit = await tx.visit.create({
        data: {
          clientMutationId: parsed.data.clientMutationId,
          childId: child.id,
          posyanduId,
          recordedById: guard.user.id,
          visitDate: parsed.data.visitDate,
          ageMonths: parsed.data.ageMonths,
          weightKg: parsed.data.weightKg,
          heightCm: parsed.data.heightCm,
          headCircCm: parsed.data.headCircCm,
          muacCm: parsed.data.muacCm,
          zBbu: who.zBBU,
          zTbu: who.zTBU,
          zBbtb: who.zBBTB,
          statusBbu: who.labelBBU,
          statusTbu: who.labelTBU,
          statusBbtb: who.labelBBTB,
          whoVersion: WHO_VERSION,
          givenItems: parsed.data.givenItems,
          notes: parsed.data.notes,
        },
      });

      // Pengurangan stok otomatis jika ada imunisasi/vitamin yang diberikan
      if (parsed.data.givenItems.length > 0) {
        const matchingStocks = await tx.posyanduStock.findMany({
          where: {
            posyanduId,
            masterStock: {
              name: { in: parsed.data.givenItems },
            },
          },
        });

        for (const stk of matchingStocks) {
          const nextQty = Math.max(0, stk.quantity - 1);
          const nextStatus: StockStatus =
            nextQty <= 0
              ? StockStatus.HABIS
              : nextQty <= stk.lowThreshold
                ? StockStatus.TERBATAS
                : StockStatus.TERSEDIA;

          await tx.posyanduStock.update({
            where: { id: stk.id },
            data: {
              quantity: nextQty,
              status: nextStatus,
              updatedById: guard.user.id,
            },
          });
        }
      }

      return visit;
    });

    return jsonOk(
      {
        data: createdVisit,
        screeningSummary: {
          overallStatus: who.overallStatus,
          disclaimer:
            "Hasil kalkulasi Z-score WHO adalah indikasi skrining awal (Permenkes No. 2/2020), bukan diagnosis medis final.",
        },
      },
      201
    );
  } catch (err) {
    // Penanganan race condition retry offline: jika P2002 pada clientMutationId, kembalikan kunjungan eksisting tanpa double-deduct stok
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      const retryBody = parsedMutationId;
      if (retryBody) {
        const existing = await prisma.visit.findUnique({
          where: { clientMutationId: retryBody },
        });
        if (existing) {
          const scopeError = assertPosyanduScope(guard.user, existing.posyanduId);
          if (scopeError) return scopeError;
          return jsonOk({ data: existing, idempotent: true }, 200);
        }
      }
    }
    return jsonError("Gagal menyimpan data kunjungan.", 500);
  }
}
