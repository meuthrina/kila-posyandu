/**
 * Endpoint CMS daftar & tambah tahapan Cara Kerja khusus Admin (`GET/POST /api/admin/how-it-works`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2D).
 */

import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/security";
import { parseCreateHowItWorksPayload } from "@/lib/validators";

// Mengambil seluruh tahapan Cara Kerja (aktif maupun nonaktif)
export async function GET(request: Request): Promise<Response> {
  const guard = await requireRole(request, [UserRole.ADMIN]);
  if (!guard.ok) return guard.response;

  try {
    const steps = await prisma.howItWorksStep.findMany({
      orderBy: { stepOrder: "asc" },
    });
    return jsonOk({ data: steps });
  } catch {
    return jsonError("Gagal memuat daftar tahapan Cara Kerja.", 500);
  }
}

// Menambahkan tahapan panduan Cara Kerja baru
export async function POST(request: Request): Promise<Response> {
  const guard = await requireRole(request, [UserRole.ADMIN]);
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json().catch(() => null);
    const parsed = parseCreateHowItWorksPayload(body);
    if (!parsed.ok) {
      return jsonError(parsed.error, 400);
    }

    const created = await prisma.howItWorksStep.create({
      data: parsed.data,
    });

    return jsonOk({ data: created }, 201);
  } catch {
    return jsonError("Gagal menambahkan tahapan Cara Kerja.", 500);
  }
}
