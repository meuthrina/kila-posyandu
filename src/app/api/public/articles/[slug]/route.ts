/**
 * Endpoint publik detail satu artikel literasi berdasarkan slug (`GET /api/public/articles/[slug]`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2B).
 */

import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/security";

// Mengambil detail artikel terpublikasi berdasarkan slug unik
export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
): Promise<Response> {
  try {
    // Membaca slug dari parameter rute dinamis Next.js 16
    const { slug } = await context.params;

    // Mencari artikel terpublikasi yang cocok dengan slug
    const article = await prisma.article.findFirst({
      where: {
        slug,
        isPublished: true,
      },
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

    if (!article) {
      return jsonError("Artikel tidak ditemukan.", 404);
    }

    return jsonOk({ data: article });
  } catch {
    return jsonError("Gagal memuat detail artikel.", 500);
  }
}
