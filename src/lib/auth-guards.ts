/**
 * Guard autentikasi & otorisasi RBAC sisi server untuk seluruh REST Route Handlers KILA.
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2 & 3.1),
 *        docs/context/audit-etika-AI.md (R2 — RBAC wajib di server, bukan hanya UI),
 *        docs/context/changelog-keputusan.md (ADR-004).
 */

import { UserRole } from "@prisma/client";
import { auth } from "@/lib/auth";
import { jsonError } from "@/lib/security";

// Struktur pengguna terautentikasi minimal yang dipakai di seluruh handler API
export interface GuardedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  posyanduId: string | null;
}

// Hasil pemeriksaan guard: sukses membawa user atau gagal membawa Response 401/403
export type GuardResult =
  | { ok: true; user: GuardedUser }
  | { ok: false; response: Response };

// Memverifikasi sesi aktif Better Auth dari header request (kembalikan 401 bila belum login)
export async function requireSession(request: Request): Promise<GuardResult> {
  // Membaca sesi dari cookie Better Auth melalui API server
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  if (!session || !session.user) {
    return {
      ok: false,
      response: jsonError("Autentikasi diperlukan. Silakan masuk terlebih dahulu.", 401),
    };
  }

  // Normalisasi peran pengguna ke enum Prisma UserRole
  const rawRole = String(session.user.role ?? "KADER").toUpperCase();
  const role: UserRole = rawRole === "ADMIN" ? UserRole.ADMIN : UserRole.KADER;
  // ID Posyandu penugasan (null untuk ADMIN)
  const posyanduId =
    typeof session.user.posyanduId === "string" && session.user.posyanduId.trim().length > 0
      ? session.user.posyanduId
      : null;

  return {
    ok: true,
    user: {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
      role,
      posyanduId,
    },
  };
}

// Memverifikasi peran RBAC (kembalikan 401 jika belum login, 403 jika role tidak sesuai atau KADER tanpa posyanduId)
export async function requireRole(
  request: Request,
  allowedRoles: UserRole[]
): Promise<GuardResult> {
  // Cek sesi terlebih dahulu
  const sessionResult = await requireSession(request);
  if (!sessionResult.ok) {
    return sessionResult;
  }

  // Periksa kecocokan peran
  if (!allowedRoles.includes(sessionResult.user.role)) {
    return {
      ok: false,
      response: jsonError("Anda tidak memiliki izin untuk mengakses sumber daya ini.", 403),
    };
  }

  // Kader wajib terikat pada satu Posyandu penugasan
  if (
    sessionResult.user.role === UserRole.KADER &&
    !sessionResult.user.posyanduId
  ) {
    return {
      ok: false,
      response: jsonError(
        "Akun Kader belum terhubung ke unit Posyandu. Hubungi Administrator Puskesmas.",
        403
      ),
    };
  }

  return sessionResult;
}

// Memastikan KADER hanya dapat mengakses data milik Posyandu penugasannya sendiri
export function assertPosyanduScope(
  user: GuardedUser,
  targetPosyanduId: string
): Response | null {
  if (user.role === UserRole.KADER && user.posyanduId !== targetPosyanduId) {
    return jsonError(
      "Akses ditolak: Anda hanya dapat mengelola data pada Posyandu penugasan Anda.",
      403
    );
  }
  return null;
}
