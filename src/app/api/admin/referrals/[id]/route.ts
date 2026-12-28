/**
 * Endpoint pembaruan status tindak lanjut rujukan khusus Admin (`PATCH /api/admin/referrals/[id]`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2D).
 */

import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/security";
import { parseUpdateReferralPayload } from "@/lib/validators";

// Memperbarui status tindak lanjut rujukan (OPEN | FOLLOWED_UP | CLOSED)
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<Response> {
  const guard = await requireRole(request, [UserRole.ADMIN]);
  if (!guard.ok) return guard.response;

  try {
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = parseUpdateReferralPayload(body);
    if (!parsed.ok) {
      return jsonError(parsed.error, 400);
    }

    const existing = await prisma.referral.findUnique({ where: { id } });
    if (!existing) {
      return jsonError("Catatan rujukan tidak ditemukan.", 404);
    }

    const updated = await prisma.referral.update({
      where: { id },
      data: parsed.data,
    });

    return jsonOk({ data: updated });
  } catch {
    return jsonError("Gagal memperbarui status rujukan.", 500);
  }
}
