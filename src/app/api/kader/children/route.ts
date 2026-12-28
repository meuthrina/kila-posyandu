/**
 * Endpoint manajemen data balita khusus Kader (`GET/POST /api/kader/children`).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2C) & docs/context/audit-etika-AI.md (UU PDP consent).
 */

import { randomBytes } from "node:crypto";
import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { hashGuardianPhone, jsonError, jsonOk } from "@/lib/security";
import { parseCreateChildPayload } from "@/lib/validators";
import { maskChildName } from "@/lib/whoCalculator";

// Mengambil daftar balita milik Posyandu penugasan Kader dengan filter pencarian opsional
export async function GET(request: Request): Promise<Response> {
  // Otorisasi wajib KADER dengan posyanduId terikat
  const guard = await requireRole(request, [UserRole.KADER]);
  if (!guard.ok) return guard.response;

  try {
    // Membaca kata kunci pencarian opsional
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q")?.trim() || undefined;
    const posyanduId = guard.user.posyanduId!;

    // Query balita di Posyandu milik Kader (diurutkan dari usia paling kecil / lahir terbaru)
    const children = await prisma.child.findMany({
      where: {
        posyanduId,
        ...(query
          ? {
              OR: [
                { fullName: { contains: query, mode: "insensitive" } },
                { kmsCode: { contains: query, mode: "insensitive" } },
                { guardianName: { contains: query, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: { birthDate: "desc" },
      select: {
        id: true,
        kmsCode: true,
        fullName: true,
        maskedName: true,
        gender: true,
        birthDate: true,
        guardianName: true,
        guardianPhoneLast4: true,
        allergies: true,
        posyanduId: true,
        consentGiven: true,
        consentAt: true,
        visits: {
          orderBy: { visitDate: "desc" },
          take: 1,
          select: {
            id: true,
            visitDate: true,
            ageMonths: true,
            weightKg: true,
            heightCm: true,
            zBbu: true,
            zTbu: true,
            zBbtb: true,
            statusBbu: true,
            statusTbu: true,
            statusBbtb: true,
          },
        },
      },
    });

    return jsonOk({ data: children });
  } catch {
    return jsonError("Gagal memuat daftar balita.", 500);
  }
}

// Mendaftarkan balita baru ke Posyandu milik Kader (wajib consentGiven === true sesuai UU PDP)
export async function POST(request: Request): Promise<Response> {
  // Otorisasi wajib KADER dengan posyanduId terikat
  const guard = await requireRole(request, [UserRole.KADER]);
  if (!guard.ok) return guard.response;

  try {
    // Validasi payload JSON termasuk persetujuan eksplisit UU PDP
    const body = await request.json().catch(() => null);
    const parsed = parseCreateChildPayload(body);
    if (!parsed.ok) {
      return jsonError(parsed.error, 400);
    }

    const posyanduId = guard.user.posyanduId!;
    // Membuat kode KMS unik, nama tersamarkan, dan hash nomor telepon wali
    const suffix = randomBytes(3).toString("hex").toUpperCase();
    const kmsCode = `KMS-${suffix}`;
    const maskedName = maskChildName(parsed.data.fullName);
    const guardianPhoneHash = hashGuardianPhone(parsed.data.guardianPhone);
    const guardianPhoneLast4 = parsed.data.guardianPhone.slice(-4);

    // Menyimpan data balita baru beserta bukti persetujuan UU PDP
    const created = await prisma.child.create({
      data: {
        kmsCode,
        fullName: parsed.data.fullName,
        maskedName,
        gender: parsed.data.gender,
        birthDate: parsed.data.birthDate,
        guardianName: parsed.data.guardianName,
        guardianPhoneHash,
        guardianPhoneLast4,
        allergies: parsed.data.allergies,
        posyanduId,
        consentGiven: true,
        consentAt: new Date(),
        consentTextVersion: parsed.data.consentTextVersion,
      },
      select: {
        id: true,
        kmsCode: true,
        fullName: true,
        maskedName: true,
        gender: true,
        birthDate: true,
        guardianName: true,
        guardianPhoneLast4: true,
        allergies: true,
        posyanduId: true,
        consentGiven: true,
        consentAt: true,
        consentTextVersion: true,
      },
    });

    return jsonOk({ data: created }, 201);
  } catch {
    return jsonError("Gagal menyimpan data balita baru.", 500);
  }
}
