/**
 * Endpoint penandaan rujukan balita berisiko khusus Administrator Puskesmas (`POST /api/admin/referrals`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2D).
 */

import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/security";
import { parseCreateReferralPayload } from "@/lib/validators";

// Membuat catatan rujukan baru ke Puskesmas/RSUD untuk balita berisiko
export async function POST(request: Request): Promise<Response> {
  const guard = await requireRole(request, [UserRole.ADMIN]);
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json().catch(() => null);
    const parsed = parseCreateReferralPayload(body);
    if (!parsed.ok) {
      return jsonError(parsed.error, 400);
    }

    // Pastikan balita eksis untuk memperoleh posyanduId terkait
    const child = await prisma.child.findUnique({
      where: { id: parsed.data.childId },
      select: { id: true, posyanduId: true },
    });
    if (!child) {
      return jsonError("Data balita tidak ditemukan.", 404);
    }

    // Bila visitId disertakan, pastikan milik balita yang sama
    if (parsed.data.visitId) {
      const visit = await prisma.visit.findFirst({
        where: { id: parsed.data.visitId, childId: child.id },
        select: { id: true },
      });
      if (!visit) {
        return jsonError("Data kunjungan tidak cocok dengan balita terkait.", 400);
      }
    }

    const created = await prisma.referral.create({
      data: {
        childId: child.id,
        visitId: parsed.data.visitId,
        posyanduId: child.posyanduId,
        markedById: guard.user.id,
        reason: parsed.data.reason,
        targetFacility: parsed.data.targetFacility,
        notes: parsed.data.notes,
      },
    });

    return jsonOk({ data: created }, 201);
  } catch {
    return jsonError("Gagal membuat catatan rujukan.", 500);
  }
}
