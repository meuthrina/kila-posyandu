/**
 * Endpoint publik daftar artikel literasi terpublikasi (`GET /api/public/articles`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2B).
 */

import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/security";

// Mengambil daftar artikel literasi yang berstatus isPublished = true
export async function GET(request: Request): Promise<Response> {
  try {
    // Membaca filter opsional kategori dan kata kunci pencarian
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category")?.trim() || undefined;
    const query = searchParams.get("q")?.trim() || undefined;

    // Query artikel terpublikasi diurutkan dari terbaru
    const articles = await prisma.article.findMany({
      where: {
        isPublished: true,
        ...(category ? { category } : {}),
        ...(query
          ? {
              OR: [
                { title: { contains: query, mode: "insensitive" } },
                { excerpt: { contains: query, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }],
      select: {
        id: true,
        slug: true,
        title: true,
        category: true,
        excerpt: true,
        content: true,
        referenceSource: true,
        publishedAt: true,
        updatedAt: true,
      },
    });

    return jsonOk({ data: articles });
  } catch {
    return jsonError("Gagal memuat artikel literasi.", 500);
  }
}
