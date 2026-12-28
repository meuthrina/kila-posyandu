/**
 * Endpoint pembaruan stok tunggal khusus Kader (`PATCH /api/kader/stocks/[id]`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2C) — terkunci pada Posyandu milik Kader.
 */

import { StockStatus, UserRole } from "@prisma/client";
import { assertPosyanduScope, requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/security";
import { parseUpdateKaderStockPayload } from "@/lib/validators";

// Mengubah jumlah atau ambang batas stok pada Posyandu milik Kader
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<Response> {
  const guard = await requireRole(request, [UserRole.KADER]);
  if (!guard.ok) return guard.response;

  try {
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = parseUpdateKaderStockPayload(body);
    if (!parsed.ok) {
      return jsonError(parsed.error, 400);
    }

    // Pastikan stok eksis dan milik Posyandu Kader
    const existing = await prisma.posyanduStock.findUnique({ where: { id } });
    if (!existing) {
      return jsonError("Data stok tidak ditemukan.", 404);
    }
    const scopeError = assertPosyanduScope(guard.user, existing.posyanduId);
    if (scopeError) return scopeError;

    // Hitung ulang jumlah & status ketersediaan terbaru
    const nextQty = parsed.data.quantity ?? existing.quantity;
    const nextLow = parsed.data.lowThreshold ?? existing.lowThreshold;
    const nextStatus: StockStatus =
      nextQty <= 0
        ? StockStatus.HABIS
        : nextQty <= nextLow
          ? StockStatus.TERBATAS
          : StockStatus.TERSEDIA;

    const updated = await prisma.posyanduStock.update({
      where: { id },
      data: {
        quantity: nextQty,
        lowThreshold: nextLow,
        status: nextStatus,
        updatedById: guard.user.id,
      },
    });

    return jsonOk({ data: updated });
  } catch {
    return jsonError("Gagal memperbarui stok Posyandu.", 500);
  }
}
