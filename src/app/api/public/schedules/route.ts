/**
 * Endpoint publik jadwal kegiatan Posyandu (`GET /api/public/schedules`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2B).
 */

import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/security";
import { parseMonthRange } from "@/lib/validators";

// Mengambil daftar jadwal Posyandu publik dengan filter opsional posyanduId & month (YYYY-MM)
export async function GET(request: Request): Promise<Response> {
  try {
    // Membaca parameter filter dari URL
    const { searchParams } = new URL(request.url);
    const posyanduId = searchParams.get("posyanduId")?.trim() || undefined;
    const monthCheck = parseMonthRange(searchParams.get("month"));
    if (!monthCheck.ok) {
      return jsonError(monthCheck.error, 400);
    }

    // Query jadwal yang tidak dibatalkan untuk Posyandu aktif
    const schedules = await prisma.schedule.findMany({
      where: {
        ...(posyanduId ? { posyanduId } : {}),
        ...(monthCheck.data
          ? {
              eventDate: {
                gte: monthCheck.data.start,
                lt: monthCheck.data.end,
              },
            }
          : {}),
        posyandu: { isActive: true },
      },
      orderBy: { eventDate: "asc" },
      select: {
        id: true,
        posyanduId: true,
        title: true,
        eventDate: true,
        startTime: true,
        endTime: true,
        location: true,
        notes: true,
        status: true,
        posyandu: {
          select: {
            id: true,
            code: true,
            name: true,
            kelurahan: true,
            city: true,
          },
        },
      },
    });

    return jsonOk({ data: schedules });
  } catch {
    return jsonError("Gagal memuat jadwal Posyandu.", 500);
  }
}
