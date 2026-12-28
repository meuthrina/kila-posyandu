/**
 * Endpoint CMS pembaruan Posyandu tunggal khusus Admin (`PATCH /api/admin/posyandu/[id]`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2D).
 */

import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/security";

// Memperbarui data atau status aktif/nonaktif satu unit Posyandu
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<Response> {
  const guard = await requireRole(request, [UserRole.ADMIN]);
  if (!guard.ok) return guard.response;

  try {
    const { id } = await context.params;
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object") {
      return jsonError("Payload JSON tidak valid.", 400);
    }

    const existing = await prisma.posyandu.findUnique({ where: { id } });
    if (!existing) {
      return jsonError("Posyandu tidak ditemukan.", 404);
    }

    // Menyusun field pembaruan tervalidasi
    const updateData: {
      name?: string;
      rw?: string;
      kelurahan?: string;
      kecamatan?: string;
      city?: string;
      address?: string;
      isActive?: boolean;
    } = {};

    if (typeof body.name === "string" && body.name.trim().length >= 3) {
      updateData.name = body.name.trim();
    }
    if (typeof body.rw === "string" && body.rw.trim().length >= 1) {
      updateData.rw = body.rw.trim();
    }
    if (typeof body.kelurahan === "string" && body.kelurahan.trim().length >= 2) {
      updateData.kelurahan = body.kelurahan.trim();
    }
    if (typeof body.kecamatan === "string" && body.kecamatan.trim().length >= 2) {
      updateData.kecamatan = body.kecamatan.trim();
    }
    if (typeof body.city === "string" && body.city.trim().length >= 2) {
      updateData.city = body.city.trim();
    }
    if (typeof body.address === "string" && body.address.trim().length >= 5) {
      updateData.address = body.address.trim();
    }
    if (typeof body.isActive === "boolean") {
      updateData.isActive = body.isActive;
    }

    const updated = await prisma.posyandu.update({
      where: { id },
      data: updateData,
    });

    return jsonOk({ data: updated });
  } catch {
    return jsonError("Gagal memperbarui data Posyandu.", 500);
  }
}
