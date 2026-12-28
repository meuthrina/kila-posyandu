/**
 * Endpoint health check ringan (`GET /api/health`) untuk smoke test status aplikasi & koneksi Neon PostgreSQL.
 * Acuan: docs/context/arsitektur-db-api.md & docs/context/audit-etika-AI.md (tanpa info sensitif/stack trace/env).
 */

import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/security";

// Memeriksa kesiapan runtime aplikasi dan konektivitas database secara ringan
export async function GET(): Promise<Response> {
  try {
    // Ping query minimal ke PostgreSQL tanpa membaca data domain apa pun
    await prisma.$queryRaw`SELECT 1`;
    return jsonOk({
      status: "ok",
      db: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch {
    return jsonError("Koneksi database sedang tidak tersedia.", 503, {
      status: "degraded",
      db: "unreachable",
    });
  }
}
