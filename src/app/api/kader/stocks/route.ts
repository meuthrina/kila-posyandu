/**
 * Endpoint manajemen stok Posyandu khusus Kader (`GET/POST /api/kader/stocks`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2C) — Kader menambah stok melalui dropdown MasterStock Admin.
 */

import { StockStatus, UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/security";
import { parseCreateKaderStockPayload } from "@/lib/validators";

// Menentukan status stok otomatis dari jumlah dan ambang batas rendah
function resolveStockStatus(quantity: number, lowThreshold: number): StockStatus {
  if (quantity <= 0) return StockStatus.HABIS;
  if (quantity <= lowThreshold) return StockStatus.TERBATAS;
  return StockStatus.TERSEDIA;
}

// Mengambil daftar stok milik Posyandu Kader beserta katalog MasterStock aktif
export async function GET(request: Request): Promise<Response> {
  const guard = await requireRole(request, [UserRole.KADER]);
  if (!guard.ok) return guard.response;

  try {
    const posyanduId = guard.user.posyanduId!;

    // Ambil stok Posyandu dan daftar MasterStock aktif secara paralel
    const [stocks, masterCatalog] = await Promise.all([
      prisma.posyanduStock.findMany({
        where: { posyanduId },
        orderBy: { masterStock: { name: "asc" } },
        include: {
          masterStock: {
            select: {
              id: true,
              code: true,
              name: true,
              category: true,
              unit: true,
              minAgeMonths: true,
            },
          },
        },
      }),
      prisma.masterStock.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        select: {
          id: true,
          code: true,
          name: true,
          category: true,
          unit: true,
          minAgeMonths: true,
        },
      }),
    ]);

    return jsonOk({ data: { stocks, masterCatalog } });
  } catch {
    return jsonError("Gagal memuat data stok Posyandu.", 500);
  }
}

// Menambah atau memperbarui stok Posyandu Kader berdasarkan pilihan MasterStock aktif
export async function POST(request: Request): Promise<Response> {
  const guard = await requireRole(request, [UserRole.KADER]);
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json().catch(() => null);
    const parsed = parseCreateKaderStockPayload(body);
    if (!parsed.ok) {
      return jsonError(parsed.error, 400);
    }

    const posyanduId = guard.user.posyanduId!;

    // Pastikan masterStockId ada dan berstatus aktif
    const master = await prisma.masterStock.findFirst({
      where: { id: parsed.data.masterStockId, isActive: true },
    });
    if (!master) {
      return jsonError("Jenis stok master tidak ditemukan atau sudah dinonaktifkan.", 404);
    }

    const status = resolveStockStatus(parsed.data.quantity, parsed.data.lowThreshold);

    // Upsert stok berdasarkan kunci unik (posyanduId, masterStockId)
    const saved = await prisma.posyanduStock.upsert({
      where: {
        posyanduId_masterStockId: {
          posyanduId,
          masterStockId: master.id,
        },
      },
      update: {
        quantity: parsed.data.quantity,
        lowThreshold: parsed.data.lowThreshold,
        status,
        updatedById: guard.user.id,
      },
      create: {
        posyanduId,
        masterStockId: master.id,
        quantity: parsed.data.quantity,
        lowThreshold: parsed.data.lowThreshold,
        status,
        updatedById: guard.user.id,
      },
      include: {
        masterStock: {
          select: {
            id: true,
            code: true,
            name: true,
            category: true,
            unit: true,
          },
        },
      },
    });

    return jsonOk({ data: saved }, 201);
  } catch {
    return jsonError("Gagal menyimpan stok Posyandu.", 500);
  }
}
