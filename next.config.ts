/**
 * Konfigurasi Next.js 16.5.1 KILA Posyandu dengan Cache Components, Partial Prefetching,
 * Turbopack Tailwind CSS v4, dan HTTP Security Headers dasar (OWASP).
 * Acuan: docs/context/arsitektur-db-api.md (Bagian 3.6) & docs/context/audit-etika-AI.md (R2 OWASP).
 */

import type { NextConfig } from "next";

// Daftar HTTP security headers dasar untuk seluruh rute aplikasi
const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

// Objek konfigurasi utama Next.js 16.5.1
const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Menerapkan security headers dasar di seluruh path tanpa mengganggu aset lokal
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: SECURITY_HEADERS,
      },
    ];
  },
};

export default nextConfig;
