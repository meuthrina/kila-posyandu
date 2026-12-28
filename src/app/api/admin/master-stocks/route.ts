/**
 * Endpoint CMS katalog Master Jenis Stok khusus Admin (`GET/POST /api/admin/master-stocks`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2D) — sumber dropdown stok Kader.
 */

import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/security";
import { parseCreateMasterStockPayload } from "@/lib/validators";

// Mengambil seluruh katalog MasterStock
export async function GET(request: Request): Promise<Response> {
  const guard = await requireRole(request, [UserRole.ADMIN]);
  if (!guard.ok) return guard.response;

  try {
    const items = await prisma.masterStock.findMany({
      orderBy: [{ category: "asc" }, { name: "asc" }],
    });
    return jsonOk({ data: items });
  } catch {
    return jsonError("Gagal memuat katalog master stok.", 500);
  }
}

// Menambahkan jenis stok baru ke katalog master sistem
export async function POST(request: Request): Promise<Response> {
  const guard = await requireRole(request, [UserRole.ADMIN]);
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json().catch(() => null);
    const parsed = parseCreateMasterStockPayload(body);
    if (!parsed.ok) {
      return jsonError(parsed.error, 400);
    }

    const duplicate = await prisma.masterStock.findUnique({
      where: { code: parsed.data.code },
      select: { id: true },
    });
    if (duplicate) {
      return jsonError("Kode master stok sudah digunakan.", 409);
    }

    const created = await prisma.masterStock.create({
      data: parsed.data,
    });

    return jsonOk({ data: created }, 201);
  } catch {
    return jsonError("Gagal menambahkan master stok baru.", 500);
  }
}
