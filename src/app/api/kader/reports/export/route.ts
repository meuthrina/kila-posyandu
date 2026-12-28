/**
 * Endpoint ekspor CSV register anonim bulanan khusus Kader (`GET /api/kader/reports/export`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2C & 3.4) & docs/context/audit-etika-AI.md (R2 CSV formula injection).
 */

import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { buildCsvDocument, jsonError } from "@/lib/security";
import { parseMonthRange } from "@/lib/validators";

// Mengunduh file CSV register anonim Posyandu milik Kader yang sudah disanitasi dari formula injection
export async function GET(request: Request): Promise<Response> {
  const guard = await requireRole(request, [UserRole.KADER]);
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(request.url);
    const monthParam = searchParams.get("month");
    const monthCheck = parseMonthRange(monthParam);
    if (!monthCheck.ok) {
      return jsonError(monthCheck.error, 400);
    }

    const posyanduId = guard.user.posyanduId!;

    // Ambil kunjungan Posyandu memakai identitas tersamarkan (tanpa nama asli)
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

    // Header & baris data CSV register anonim
    const headers = [
      "Tanggal Kunjungan",
      "Kode KMS",
      "Nama Tersamarkan",
      "Jenis Kelamin",
      "Usia (Bulan)",
      "BB (kg)",
      "TB (cm)",
      "LK (cm)",
      "LiLA (cm)",
      "Z BB/U",
      "Status BB/U",
      "Z TB/U",
      "Status TB/U",
      "Z BB/TB",
      "Status BB/TB",
      "Imunisasi/Vitamin",
    ];

    const rows = visits.map((v) => [
      v.visitDate.toISOString().slice(0, 10),
      v.child.kmsCode,
      v.child.maskedName,
      v.child.gender,
      v.ageMonths,
      v.weightKg,
      v.heightCm,
      v.headCircCm ?? "",
      v.muacCm ?? "",
      v.zBbu,
      v.statusBbu,
      v.zTbu,
      v.statusTbu,
      v.zBbtb,
      v.statusBbtb,
      v.givenItems.join("; "),
    ]);

    // Bangun dokumen CSV UTF-8 BOM dengan proteksi formula injection
    const csvContent = buildCsvDocument(headers, rows);
    const filename = `rekap-kader-${monthParam ?? "semua"}.csv`;

    return new Response(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return jsonError("Gagal mengekspor laporan CSV Kader.", 500);
  }
}
