/**
 * Endpoint CMS ubah & hapus artikel Literasi tunggal khusus Admin (`PATCH/DELETE /api/admin/articles/[id]`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2D).
 */

import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/security";

// Memperbarui isi, status publikasi, atau rujukan artikel literasi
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

    const existing = await prisma.article.findUnique({ where: { id } });
    if (!existing) {
      return jsonError("Artikel tidak ditemukan.", 404);
    }

    // Menyusun field pembaruan parsial tervalidasi
    const updateData: {
      title?: string;
      category?: string;
      excerpt?: string;
      content?: string;
      referenceSource?: string | null;
      isPublished?: boolean;
      publishedAt?: Date | null;
    } = {};

    if (typeof body.title === "string" && body.title.trim().length >= 5) {
      updateData.title = body.title.trim();
    }
    if (typeof body.category === "string" && body.category.trim().length >= 2) {
      updateData.category = body.category.trim();
    }
    if (typeof body.excerpt === "string" && body.excerpt.trim().length >= 10) {
      updateData.excerpt = body.excerpt.trim();
    }
    if (typeof body.content === "string" && body.content.trim().length >= 20) {
      updateData.content = body.content.trim();
    }
    if (body.referenceSource === null) {
      updateData.referenceSource = null;
    } else if (typeof body.referenceSource === "string") {
      updateData.referenceSource = body.referenceSource.trim() || null;
    }
    if (typeof body.isPublished === "boolean") {
      updateData.isPublished = body.isPublished;
      if (body.isPublished && !existing.publishedAt) {
        updateData.publishedAt = new Date();
      }
    }

    const updated = await prisma.article.update({
      where: { id },
      data: updateData,
    });

    return jsonOk({ data: updated });
  } catch {
    return jsonError("Gagal memperbarui artikel literasi.", 500);
  }
}

// Menghapus artikel literasi secara permanen
export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<Response> {
  const guard = await requireRole(request, [UserRole.ADMIN]);
  if (!guard.ok) return guard.response;

  try {
    const { id } = await context.params;
    const existing = await prisma.article.findUnique({ where: { id } });
    if (!existing) {
      return jsonError("Artikel tidak ditemukan.", 404);
    }

    await prisma.article.delete({ where: { id } });
    return jsonOk({ deleted: true, id });
  } catch {
    return jsonError("Gagal menghapus artikel literasi.", 500);
  }
}
