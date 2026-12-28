/**
 * Endpoint ekspor CSV laporan lintas wilayah khusus Administrator Puskesmas (`GET /api/admin/monitoring/export`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2D & 3.4) & docs/context/audit-etika-AI.md (R2 CSV sanitization).
 */

import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { buildCsvDocument, jsonError } from "@/lib/security";
import { parseMonthRange } from "@/lib/validators";

// Mengunduh file CSV monitoring lintas Posyandu yang telah disanitasi dari formula injection
export async function GET(request: Request): Promise<Response> {
  const guard = await requireRole(request, [UserRole.ADMIN]);
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(request.url);
    const posyanduId = searchParams.get("posyanduId")?.trim() || undefined;
    const monthParam = searchParams.get("month");
    const monthCheck = parseMonthRange(monthParam);
    if (!monthCheck.ok) {
      return jsonError(monthCheck.error, 400);
    }

    // Ambil kunjungan lintas Posyandu dengan identitas anak tersamarkan
    const visits = await prisma.visit.findMany({
      where: {
        ...(posyanduId ? { posyanduId } : {}),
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
            kmsCode: true,
            maskedName: true,
            gender: true,
          },
        },
        posyandu: {
          select: {
            code: true,
            name: true,
            kelurahan: true,
            city: true,
          },
        },
      },
    });

    // Header & baris data CSV lintas wilayah Puskesmas
    const headers = [
      "Tanggal Kunjungan",
      "Kode Posyandu",
      "Nama Posyandu",
      "Kelurahan",
      "Kota",
      "Kode KMS",
      "Nama Tersamarkan",
      "JK",
      "Usia (Bulan)",
      "BB (kg)",
      "TB (cm)",
      "Z BB/U",
      "Status BB/U",
      "Z TB/U",
      "Status TB/U",
      "Z BB/TB",
      "Status BB/TB",
    ];

    const rows = visits.map((v) => [
      v.visitDate.toISOString().slice(0, 10),
      v.posyandu.code,
      v.posyandu.name,
      v.posyandu.kelurahan,
      v.posyandu.city,
      v.child.kmsCode,
      v.child.maskedName,
      v.child.gender,
      v.ageMonths,
      v.weightKg,
      v.heightCm,
      v.zBbu,
      v.statusBbu,
      v.zTbu,
      v.statusTbu,
      v.zBbtb,
      v.statusBbtb,
    ]);

    const csvContent = buildCsvDocument(headers, rows);
    const filename = `monitoring-puskesmas-${monthParam ?? "semua"}.csv`;

    return new Response(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return jsonError("Gagal mengekspor laporan CSV monitoring.", 500);
  }
}
