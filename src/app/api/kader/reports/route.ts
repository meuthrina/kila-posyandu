/**
 * Endpoint rekap bulanan & register anonim khusus Kader (`GET /api/kader/reports`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2C) & docs/context/audit-etika-AI.md (UU PDP — register anonim).
 */

import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/security";
import { parseMonthRange } from "@/lib/validators";

// Mengambil ringkasan KPI bulanan dan daftar register anonim Posyandu milik Kader
export async function GET(request: Request): Promise<Response> {
  const guard = await requireRole(request, [UserRole.KADER]);
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(request.url);
    const monthCheck = parseMonthRange(searchParams.get("month"));
    if (!monthCheck.ok) {
      return jsonError(monthCheck.error, 400);
    }

    const posyanduId = guard.user.posyanduId!;

    // Ambil kunjungan Posyandu dengan identitas anak tersamarkan (maskedName)
    const visits = await prisma.visit.findMany({
      where: {
        posyanduId,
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
      select: {
        id: true,
        visitDate: true,
        ageMonths: true,
        weightKg: true,
        heightCm: true,
        headCircCm: true,
        muacCm: true,
        zBbu: true,
        zTbu: true,
        zBbtb: true,
        statusBbu: true,
        statusTbu: true,
        statusBbtb: true,
        givenItems: true,
        child: {
          select: {
            kmsCode: true,
            maskedName: true,
            gender: true,
          },
        },
      },
    });

    // Hitung ringkasan KPI bulanan Posyandu
    const totalVisits = visits.length;
    const riskTbuCount = visits.filter((v) => v.zTbu < -2.0).length;
    const riskBbuCount = visits.filter((v) => v.zBbu < -2.0).length;

    return jsonOk({
      data: {
        summary: {
          totalVisits,
          riskTbuCount,
          riskBbuCount,
        },
        register: visits,
      },
    });
  } catch {
    return jsonError("Gagal memuat laporan bulanan Kader.", 500);
  }
}
