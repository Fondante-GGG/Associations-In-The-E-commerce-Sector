import type { NextConfig } from "next";

const api = process.env.API_URL ?? "http://127.0.0.1:8010";

const config: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  images: { formats: ["image/webp"] },
  rewrites: async () => [
    { source: "/api/v1/:path*", destination: `${api}/api/v1/:path*` },
    { source: "/media/:path*", destination: `${api}/media/:path*` },
  ],
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        // По http браузер этот заголовок не учитывает, локальной работе он не мешает
        { key: "Strict-Transport-Security", value: "max-age=31536000" },
        { key: "Content-Security-Policy", value: "base-uri 'self'; object-src 'none'; frame-ancestors 'self'; form-action 'self'" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    },
  ],
};
export default config;
