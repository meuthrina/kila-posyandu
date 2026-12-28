/**
 * Endpoint publik ketersediaan stok vaksin/vitamin per Posyandu (`GET /api/public/stocks`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2B).
 */

import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/security";

// Mengambil daftar ketersediaan stok publik lintas Posyandu aktif (filter opsional posyanduId)
export async function GET(request: Request): Promise<Response> {
  try {
    // Membaca filter posyanduId opsional dari query string
    const { searchParams } = new URL(request.url);
    const posyanduId = searchParams.get("posyanduId")?.trim() || undefined;

    // Query stok Posyandu aktif beserta informasi katalog master
    const stocks = await prisma.posyanduStock.findMany({
      where: {
        ...(posyanduId ? { posyanduId } : {}),
        posyandu: { isActive: true },
        masterStock: { isActive: true },
      },
      orderBy: [{ posyandu: { name: "asc" } }, { masterStock: { name: "asc" } }],
      select: {
        id: true,
        posyanduId: true,
        quantity: true,
        lowThreshold: true,
        status: true,
        updatedAt: true,
        posyandu: {
          select: {
            id: true,
            code: true,
            name: true,
            kelurahan: true,
          },
        },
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
    });

    return jsonOk({ data: stocks });
  } catch {
    return jsonError("Gagal memuat data ketersediaan stok.", 500);
  }
}
