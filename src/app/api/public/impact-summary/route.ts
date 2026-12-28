/**
 * Endpoint publik ringkasan dampak sosial agregat & anonim untuk halaman Mitra (`/mitra`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2B) & docs/context/audit-etika-AI.md (UU PDP — tanpa data individu).
 */

import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/security";

// Menghitung statistik agregat anonim lintas Posyandu tanpa mengekspos data pribadi anak
export async function GET(): Promise<Response> {
  try {
    // Agregasi paralel jumlah unit Posyandu, balita terdaftar, kunjungan, rujukan, dan indikasi risiko TB/U
    const [
      activePosyanduCount,
      totalChildrenCount,
      totalVisitsCount,
      riskStuntingVisitsCount,
      activeReferralsCount,
      posyanduBreakdown,
    ] = await Promise.all([
      prisma.posyandu.count({ where: { isActive: true } }),
      prisma.child.count(),
      prisma.visit.count(),
      prisma.visit.count({ where: { zTbu: { lt: -2.0 } } }),
      prisma.referral.count(),
      prisma.posyandu.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          kelurahan: true,
          city: true,
          _count: {
            select: {
              children: true,
              visits: true,
              referrals: true,
            },
          },
        },
      }),
    ]);

    // Persentase kunjungan dengan indikasi skrining TB/U < -2 SD (agregat anonim)
    const riskStuntingPct =
      totalVisitsCount > 0
        ? Number(((riskStuntingVisitsCount / totalVisitsCount) * 100).toFixed(1))
        : 0;

    return jsonOk({
      data: {
        activePosyanduCount,
        totalChildrenCount,
        totalVisitsCount,
        riskStuntingVisitsCount,
        riskStuntingPct,
        activeReferralsCount,
        posyanduBreakdown: posyanduBreakdown.map((p) => ({
          id: p.id,
          name: p.name,
          kelurahan: p.kelurahan,
          city: p.city,
          childrenCount: p._count.children,
          visitsCount: p._count.visits,
          referralsCount: p._count.referrals,
        })),
        privacyNotice:
          "Statistik ini bersifat agregat dan anonim tanpa menampilkan nama, nomor telepon, atau identitas individu balita (UU No. 27/2022).",
      },
    });
  } catch {
    return jsonError("Gagal memuat ringkasan dampak sosial.", 500);
  }
}
