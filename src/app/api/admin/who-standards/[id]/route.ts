/**
 * Endpoint CMS pembaruan ambang referensi Standar WHO khusus Admin (`PATCH /api/admin/who-standards/[id]`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2D — mencatat updatedById & updatedAt),
 *        docs/context/audit-etika-AI.md (audit perubahan ambang skrining WHO).
 */

import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/security";
import { parseUpdateWhoStandardPayload } from "@/lib/validators";

// Memperbarui ambang batas / metadata standar WHO sambil mencatat jejak audit updatedById & updatedAt
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<Response> {
  const guard = await requireRole(request, [UserRole.ADMIN]);
  if (!guard.ok) return guard.response;

  try {
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = parseUpdateWhoStandardPayload(body);
    if (!parsed.ok) {
      return jsonError(parsed.error, 400);
    }

    const existing = await prisma.whoStandard.findUnique({ where: { id } });
    if (!existing) {
      return jsonError("Standar referensi WHO tidak ditemukan.", 404);
    }

    const updated = await prisma.whoStandard.update({
      where: { id },
      data: {
        ...parsed.data,
        updatedById: guard.user.id,
      },
      include: {
        updatedBy: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    return jsonOk({ data: updated });
  } catch {
    return jsonError("Gagal memperbarui standar referensi WHO.", 500);
  }
}
