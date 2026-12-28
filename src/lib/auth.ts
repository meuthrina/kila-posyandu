/**
 * Konfigurasi server Better Auth dengan adapter Prisma untuk autentikasi & RBAC KILA.
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 1A, 2A, 3),
 *        docs/context/changelog-keputusan.md (ADR-004),
 *        docs/context/audit-etika-AI.md (R2 — tanpa kredensial hardcoded).
 * Catatan Vercel: Mendukung BETTER_AUTH_URL, Vercel Production URL, dan Vercel Preview URL.
 */

import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { prisma } from "@/lib/prisma";

// Menentukan baseURL dinamis agar kompatibel di lokal, Vercel Production, dan Vercel Preview
function resolveAuthBaseUrl(): string | undefined {
  if (process.env.BETTER_AUTH_URL) {
    return process.env.BETTER_AUTH_URL;
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return undefined;
}

// Menyusun daftar origin tepercaya untuk proteksi CSRF/Origin Better Auth di lokal & Vercel
function resolveTrustedOrigins(): string[] {
  const origins = new Set<string>(["http://localhost:3000"]);
  if (process.env.BETTER_AUTH_URL) {
    origins.add(process.env.BETTER_AUTH_URL);
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    origins.add(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  }
  if (process.env.VERCEL_URL) {
    origins.add(`https://${process.env.VERCEL_URL}`);
  }
  return Array.from(origins);
}

// Instance utama Better Auth di sisi server dengan peran RBAC KADER | ADMIN dan posyanduId
export const auth = betterAuth({
  baseURL: resolveAuthBaseUrl(),
  trustedOrigins: resolveTrustedOrigins(),
  secret: process.env.BETTER_AUTH_SECRET,
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
  },
  user: {
    additionalFields: {
      // Peran RBAC akun (diatur server/seed, tidak dapat ditimpa langsung dari input pendaftaran publik)
      role: {
        type: "string",
        required: false,
        defaultValue: "KADER",
        input: false,
      },
      // ID Posyandu penugasan untuk peran KADER (null untuk ADMIN Puskesmas)
      posyanduId: {
        type: "string",
        required: false,
        defaultValue: null,
        input: true,
      },
    },
  },
  plugins: [
    // Integrasi cookie Next.js App Router agar aksi server-side tetap sinkron dengan sesi
    nextCookies(),
  ],
});

// Tipe sesi terinferensi dari konfigurasi server Better Auth (termasuk role & posyanduId)
export type AuthSession = typeof auth.$Infer.Session;
