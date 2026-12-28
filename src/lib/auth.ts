/**
 * Konfigurasi server Better Auth dengan adapter Prisma untuk autentikasi & RBAC KILA.
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 1A, 2A, 3),
 *        docs/context/changelog-keputusan.md (ADR-004),
 *        docs/context/audit-etika-AI.md (R2 — tanpa kredensial hardcoded).
 */

import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { prisma } from "@/lib/prisma";

// Instance utama Better Auth di sisi server dengan peran RBAC KADER | ADMIN dan posyanduId
export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL,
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
