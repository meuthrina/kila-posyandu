/**
 * Endpoint CMS daftar metadata & ambang referensi Standar WHO khusus Admin (`GET /api/admin/who-standards`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2D) & docs/context/audit-etika-AI.md (WHO deterministik non-AI).
 */

import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/security";

// Mengambil seluruh konfigurasi ambang skrining WHO (Permenkes No. 2/2020) beserta jejak pembaruan
export async function GET(request: Request): Promise<Response> {
  const guard = await requireRole(request, [UserRole.ADMIN]);
  if (!guard.ok) return guard.response;

  try {
    const standards = await prisma.whoStandard.findMany({
      orderBy: [{ indicator: "asc" }, { lowThresholdSd: "asc" }],
      include: {
        updatedBy: {
          select: { id: true, name: true, email: true },
        },
      },
    });
    return jsonOk({ data: standards });
  } catch {
    return jsonError("Gagal memuat standar referensi WHO.", 500);
  }
}
