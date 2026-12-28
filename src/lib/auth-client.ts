/**
 * Client helper Better Auth untuk komponen React/Next.js di sisi browser.
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2A) & docs/context/changelog-keputusan.md (ADR-004).
 */

"use client";

import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";
import type { auth } from "@/lib/auth";

// Instance Better Auth client yang mewarisi tipe field tambahan (role & posyanduId) dari konfigurasi server
export const authClient = createAuthClient({
  plugins: [inferAdditionalFields<typeof auth>()],
});

// Hook & helper autentikasi siap pakai untuk alur login, daftar, logout, dan baca sesi di UI
export const { signIn, signUp, signOut, useSession } = authClient;
