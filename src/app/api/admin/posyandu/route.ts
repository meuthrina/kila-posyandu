/**
 * Endpoint CMS daftar & tambah Posyandu binaan khusus Admin (`GET/POST /api/admin/posyandu`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2D) — arsitektur multi-Posyandu.
 */

import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/security";
import { parseCreatePosyanduPayload } from "@/lib/validators";

// Mengambil seluruh daftar Posyandu (aktif maupun nonaktif) beserta jumlah balita & kader
export async function GET(request: Request): Promise<Response> {
  const guard = await requireRole(request, [UserRole.ADMIN]);
  if (!guard.ok) return guard.response;

  try {
    const posyanduList = await prisma.posyandu.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: {
            children: true,
            users: true,
            visits: true,
          },
        },
      },
    });

    return jsonOk({ data: posyanduList });
  } catch {
    return jsonError("Gagal memuat data Posyandu.", 500);
  }
}

// Menambahkan unit Posyandu baru lintas kelurahan/kota
export async function POST(request: Request): Promise<Response> {
  const guard = await requireRole(request, [UserRole.ADMIN]);
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json().catch(() => null);
    const parsed = parseCreatePosyanduPayload(body);
    if (!parsed.ok) {
      return jsonError(parsed.error, 400);
    }

    // Pastikan kode Posyandu unik
    const duplicate = await prisma.posyandu.findUnique({
      where: { code: parsed.data.code },
      select: { id: true },
    });
    if (duplicate) {
      return jsonError("Kode Posyandu sudah digunakan.", 409);
    }

    const created = await prisma.posyandu.create({
      data: parsed.data,
    });

    return jsonOk({ data: created }, 201);
  } catch {
    return jsonError("Gagal menambahkan Posyandu baru.", 500);
  }
}
