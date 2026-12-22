import type { MetadataRoute } from "next";

export const dynamic = "force-dynamic";
export default function robots(): MetadataRoute.Robots {
  const site = process.env.SITE_URL ?? "http://localhost:3010";
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin/", "/*/search"] }, sitemap: `${site}/sitemap.xml` };
}
