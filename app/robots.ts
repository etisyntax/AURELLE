import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://aurelle-hq.vercel.app";
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/account", "/staff", "/admin", "/track", "/api", "/auth", "/reset-password"] },
    sitemap: `${site}/sitemap.xml`,
  };
}
