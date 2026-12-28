/**
 * Endpoint CMS ubah & hapus tahapan Cara Kerja tunggal khusus Admin (`PATCH/DELETE /api/admin/how-it-works/[id]`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2D).
 */

import { HowItWorksAudience, UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/security";

// Memperbarui urutan, konten, audiens, atau status aktif tahapan Cara Kerja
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

    const existing = await prisma.howItWorksStep.findUnique({ where: { id } });
    if (!existing) {
      return jsonError("Tahapan Cara Kerja tidak ditemukan.", 404);
    }

    // Menyusun field pembaruan parsial tervalidasi
    const updateData: {
      stepOrder?: number;
      title?: string;
      description?: string;
      audience?: HowItWorksAudience;
      isActive?: boolean;
    } = {};

    if (typeof body.stepOrder === "number" && body.stepOrder >= 1 && body.stepOrder <= 99) {
      updateData.stepOrder = Math.round(body.stepOrder);
    }
    if (typeof body.title === "string" && body.title.trim().length >= 3) {
      updateData.title = body.title.trim();
    }
    if (typeof body.description === "string" && body.description.trim().length >= 10) {
      updateData.description = body.description.trim();
    }
    if (
      typeof body.audience === "string" &&
      Object.values(HowItWorksAudience).includes(body.audience as HowItWorksAudience)
    ) {
      updateData.audience = body.audience as HowItWorksAudience;
    }
    if (typeof body.isActive === "boolean") {
      updateData.isActive = body.isActive;
    }

    const updated = await prisma.howItWorksStep.update({
      where: { id },
      data: updateData,
    });

    return jsonOk({ data: updated });
  } catch {
    return jsonError("Gagal memperbarui tahapan Cara Kerja.", 500);
  }
}

// Menghapus satu tahapan Cara Kerja
export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<Response> {
  const guard = await requireRole(request, [UserRole.ADMIN]);
  if (!guard.ok) return guard.response;

  try {
    const { id } = await context.params;
    const existing = await prisma.howItWorksStep.findUnique({ where: { id } });
    if (!existing) {
      return jsonError("Tahapan Cara Kerja tidak ditemukan.", 404);
    }

    await prisma.howItWorksStep.delete({ where: { id } });
    return jsonOk({ deleted: true, id });
  } catch {
    return jsonError("Gagal menghapus tahapan Cara Kerja.", 500);
  }
}
