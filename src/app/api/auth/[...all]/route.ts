/**
 * Route Handler catch-all Better Auth (`/api/auth/*`) untuk Next.js App Router.
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 2A & Bagian 3.6 — cacheComponents Next.js 16.5.1).
 * Catatan: Tidak memakai `export const dynamic` atau `export const runtime` karena `cacheComponents: true` aktif.
 */

import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";

// Mengekspor handler GET dan POST resmi Better Auth untuk endpoint autentikasi
export const { GET, POST } = toNextJsHandler(auth);
