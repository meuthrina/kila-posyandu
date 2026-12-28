/**
 * Endpoint CMS daftar & tambah artikel Literasi khusus Admin (`GET/POST /api/admin/articles`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2D) & docs/context/audit-etika-AI.md (R5 sumber rujukan resmi).
 */

import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/security";
import { parseCreateArticlePayload } from "@/lib/validators";

// Mengambil seluruh artikel literasi (draf maupun terpublikasi) untuk manajemen CMS Admin
export async function GET(request: Request): Promise<Response> {
  const guard = await requireRole(request, [UserRole.ADMIN]);
  if (!guard.ok) return guard.response;

  try {
    const articles = await prisma.article.findMany({
      orderBy: { updatedAt: "desc" },
      include: {
        author: {
          select: { id: true, name: true },
        },
      },
    });
    return jsonOk({ data: articles });
  } catch {
    return jsonError("Gagal memuat daftar artikel literasi.", 500);
  }
}

// Membuat artikel literasi baru oleh Administrator Puskesmas
export async function POST(request: Request): Promise<Response> {
  const guard = await requireRole(request, [UserRole.ADMIN]);
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json().catch(() => null);
    const parsed = parseCreateArticlePayload(body);
    if (!parsed.ok) {
      return jsonError(parsed.error, 400);
    }

    const duplicate = await prisma.article.findUnique({
      where: { slug: parsed.data.slug },
      select: { id: true },
    });
    if (duplicate) {
      return jsonError("Slug artikel sudah digunakan.", 409);
    }

    const created = await prisma.article.create({
      data: {
        ...parsed.data,
        authorId: guard.user.id,
        publishedAt: parsed.data.isPublished ? new Date() : null,
      },
    });

    return jsonOk({ data: created }, 201);
  } catch {
    return jsonError("Gagal membuat artikel literasi.", 500);
  }
}
