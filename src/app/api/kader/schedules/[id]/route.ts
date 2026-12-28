/**
 * Endpoint ubah & hapus jadwal tunggal khusus Kader (`PATCH/DELETE /api/kader/schedules/[id]`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2C).
 */

import { UserRole } from "@prisma/client";
import { assertPosyanduScope, requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/security";
import { parseUpdateSchedulePayload } from "@/lib/validators";

// Memperbarui detail jadwal pada Posyandu milik Kader
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<Response> {
  const guard = await requireRole(request, [UserRole.KADER]);
  if (!guard.ok) return guard.response;

  try {
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = parseUpdateSchedulePayload(body);
    if (!parsed.ok) {
      return jsonError(parsed.error, 400);
    }

    const existing = await prisma.schedule.findUnique({ where: { id } });
    if (!existing) {
      return jsonError("Jadwal tidak ditemukan.", 404);
    }
    const scopeError = assertPosyanduScope(guard.user, existing.posyanduId);
    if (scopeError) return scopeError;

    const updated = await prisma.schedule.update({
      where: { id },
      data: parsed.data,
    });

    return jsonOk({ data: updated });
  } catch {
    return jsonError("Gagal memperbarui jadwal.", 500);
  }
}

// Menghapus jadwal pada Posyandu milik Kader
export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<Response> {
  const guard = await requireRole(request, [UserRole.KADER]);
  if (!guard.ok) return guard.response;

  try {
    const { id } = await context.params;
    const existing = await prisma.schedule.findUnique({ where: { id } });
    if (!existing) {
      return jsonError("Jadwal tidak ditemukan.", 404);
    }
    const scopeError = assertPosyanduScope(guard.user, existing.posyanduId);
    if (scopeError) return scopeError;

    await prisma.schedule.delete({ where: { id } });
    return jsonOk({ deleted: true, id });
  } catch {
    return jsonError("Gagal menghapus jadwal.", 500);
  }
}
