/**
 * Endpoint manajemen jadwal Posyandu khusus Kader (`GET/POST /api/kader/schedules`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2C).
 */

import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/security";
import { parseCreateSchedulePayload } from "@/lib/validators";

// Mengambil daftar jadwal kegiatan pada Posyandu milik Kader
export async function GET(request: Request): Promise<Response> {
  const guard = await requireRole(request, [UserRole.KADER]);
  if (!guard.ok) return guard.response;

  try {
    const schedules = await prisma.schedule.findMany({
      where: { posyanduId: guard.user.posyanduId! },
      orderBy: { eventDate: "asc" },
    });

    return jsonOk({ data: schedules });
  } catch {
    return jsonError("Gagal memuat jadwal Posyandu.", 500);
  }
}

// Membuat jadwal kegiatan baru pada Posyandu milik Kader
export async function POST(request: Request): Promise<Response> {
  const guard = await requireRole(request, [UserRole.KADER]);
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json().catch(() => null);
    const parsed = parseCreateSchedulePayload(body);
    if (!parsed.ok) {
      return jsonError(parsed.error, 400);
    }

    const created = await prisma.schedule.create({
      data: {
        posyanduId: guard.user.posyanduId!,
        title: parsed.data.title,
        eventDate: parsed.data.eventDate,
        startTime: parsed.data.startTime,
        endTime: parsed.data.endTime,
        location: parsed.data.location,
        notes: parsed.data.notes,
        status: parsed.data.status,
        createdById: guard.user.id,
      },
    });

    return jsonOk({ data: created }, 201);
  } catch {
    return jsonError("Gagal membuat jadwal Posyandu.", 500);
  }
}
