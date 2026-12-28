/**
 * Endpoint publik daftar Posyandu aktif (`GET /api/public/posyandu`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2B) & Next.js 16.5.1 cacheComponents.
 */

import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/security";

// Mengambil daftar seluruh unit Posyandu aktif lintas wilayah tanpa data pribadi
export async function GET(request: Request): Promise<Response> {
  try {
    // Membaca query parameter opsional kota agar mendukung arsitektur multi-wilayah
    const { searchParams } = new URL(request.url);
    const city = searchParams.get("city")?.trim();

    // Query daftar Posyandu aktif diurutkan berdasarkan nama
    const posyanduList = await prisma.posyandu.findMany({
      where: {
        isActive: true,
        ...(city ? { city } : {}),
      },
      orderBy: { name: "asc" },
      select: {
        id: true,
        code: true,
        name: true,
        rw: true,
        kelurahan: true,
        kecamatan: true,
        city: true,
        address: true,
        isActive: true,
      },
    });

    return jsonOk({ data: posyanduList });
  } catch {
    return jsonError("Gagal memuat daftar Posyandu.", 500);
  }
}
