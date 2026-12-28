/**
 * Endpoint monitoring lintas Posyandu khusus Administrator Puskesmas (`GET /api/admin/monitoring`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2D).
 */

import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/security";
import { parseMonthRange } from "@/lib/validators";

// Mengambil KPI lintas Posyandu, kunjungan berisiko, dan status rujukan (filter posyanduId & month)
export async function GET(request: Request): Promise<Response> {
  const guard = await requireRole(request, [UserRole.ADMIN]);
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(request.url);
    const posyanduId = searchParams.get("posyanduId")?.trim() || undefined;
    const monthCheck = parseMonthRange(searchParams.get("month"));
    if (!monthCheck.ok) {
      return jsonError(monthCheck.error, 400);
    }

    // Filter kunjungan lintas Posyandu berdasarkan parameter opsional
    const visitWhere = {
      ...(posyanduId ? { posyanduId } : {}),
      ...(monthCheck.data
        ? {
            visitDate: {
              gte: monthCheck.data.start,
              lt: monthCheck.data.end,
            },
          }
        : {}),
    };

    const [totalPosyandu, totalChildren, visits, referrals] = await Promise.all([
      prisma.posyandu.count({ where: { isActive: true } }),
      prisma.child.count({ where: posyanduId ? { posyanduId } : undefined }),
      prisma.visit.findMany({
        where: visitWhere,
        orderBy: { visitDate: "desc" },
        include: {
          child: {
            select: {
              id: true,
              kmsCode: true,
              maskedName: true,
              gender: true,
            },
          },
          posyandu: {
            select: {
              id: true,
              name: true,
              kelurahan: true,
            },
          },
        },
      }),
      prisma.referral.findMany({
        where: posyanduId ? { posyanduId } : undefined,
        orderBy: { createdAt: "desc" },
        include: {
          child: {
            select: {
              id: true,
              kmsCode: true,
              maskedName: true,
            },
          },
          posyandu: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      }),
    ]);

    // Filter kunjungan dengan indikasi skrining berisiko (< -2 SD pada TB/U atau BB/U)
    const atRiskVisits = visits.filter((v) => v.zTbu < -2.0 || v.zBbu < -2.0);

    return jsonOk({
      data: {
        kpi: {
          totalPosyandu,
          totalChildren,
          totalVisits: visits.length,
          atRiskCount: atRiskVisits.length,
          openReferralsCount: referrals.filter((r) => r.status === "OPEN").length,
        },
        atRiskVisits,
        referrals,
      },
    });
  } catch {
    return jsonError("Gagal memuat data monitoring Puskesmas.", 500);
  }
}
