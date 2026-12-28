/**
 * Endpoint publik tahapan panduan Cara Kerja (`GET /api/public/how-it-works`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2B).
 */

import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/security";

// Mengambil seluruh tahapan aktif halaman Cara Kerja terurut berdasarkan stepOrder
export async function GET(): Promise<Response> {
  try {
    // Query tahapan aktif dari CMS Admin
    const steps = await prisma.howItWorksStep.findMany({
      where: { isActive: true },
      orderBy: { stepOrder: "asc" },
      select: {
        id: true,
        stepOrder: true,
        title: true,
        description: true,
        audience: true,
        updatedAt: true,
      },
    });

    return jsonOk({ data: steps });
  } catch {
    return jsonError("Gagal memuat tahapan Cara Kerja.", 500);
  }
}
