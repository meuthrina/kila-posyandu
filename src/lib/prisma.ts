/**
 * Singleton PrismaClient untuk akses database PostgreSQL (Neon) di sisi server.
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 1) & docs/context/changelog-keputusan.md (ADR-002, ADR-003).
 * Catatan: Menyimpan instance pada globalThis saat development agar hot-reload Next.js tidak membuat koneksi berlebih.
 */

import { PrismaClient } from "@prisma/client";

// Penampung tipe globalThis untuk instance PrismaClient saat mode development
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

// Membuat atau memakai ulang instance PrismaClient tunggal untuk server runtime
export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["warn", "error"]
        : ["error"],
  });

// Menyimpan referensi singleton di globalThis hanya pada lingkungan non-produksi
if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
