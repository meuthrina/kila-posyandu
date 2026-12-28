/**
 * Endpoint CMS pembaruan item MasterStock tunggal khusus Admin (`PATCH /api/admin/master-stocks/[id]`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2D).
 */

import { StockCategory, UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/security";

// Memperbarui metadata atau status aktif item MasterStock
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

    const existing = await prisma.masterStock.findUnique({ where: { id } });
    if (!existing) {
      return jsonError("Master stok tidak ditemukan.", 404);
    }

    // Menyusun field pembaruan parsial tervalidasi
    const updateData: {
      name?: string;
      category?: StockCategory;
      unit?: string;
      minAgeMonths?: number | null;
      description?: string | null;
      isActive?: boolean;
    } = {};

    if (typeof body.name === "string" && body.name.trim().length >= 2) {
      updateData.name = body.name.trim();
    }
    if (
      typeof body.category === "string" &&
      Object.values(StockCategory).includes(body.category as StockCategory)
    ) {
      updateData.category = body.category as StockCategory;
    }
    if (typeof body.unit === "string" && body.unit.trim().length >= 1) {
      updateData.unit = body.unit.trim();
    }
    if (body.minAgeMonths === null) {
      updateData.minAgeMonths = null;
    } else if (typeof body.minAgeMonths === "number" && body.minAgeMonths >= 0 && body.minAgeMonths <= 60) {
      updateData.minAgeMonths = Math.round(body.minAgeMonths);
    }
    if (body.description === null) {
      updateData.description = null;
    } else if (typeof body.description === "string") {
      updateData.description = body.description.trim() || null;
    }
    if (typeof body.isActive === "boolean") {
      updateData.isActive = body.isActive;
    }

    const updated = await prisma.masterStock.update({
      where: { id },
      data: updateData,
    });

    return jsonOk({ data: updated });
  } catch {
    return jsonError("Gagal memperbarui master stok.", 500);
  }
}
