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
      ],
    },
  ],
};
export default config;
