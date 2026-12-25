import type { MetadataRoute } from "next";

// The public pages search engines should find. Account, staff and admin areas
// and private tracking links are left out on purpose.
export default function sitemap(): MetadataRoute.Sitemap {
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://aurelle-hq.vercel.app";
  const pages: { path: string; priority: number; freq: "daily" | "weekly" | "monthly" | "yearly" }[] = [
    { path: "/", priority: 1, freq: "weekly" },
    { path: "/menu", priority: 0.9, freq: "daily" },
    { path: "/reservations", priority: 0.9, freq: "weekly" },
    { path: "/order", priority: 0.9, freq: "daily" },
    { path: "/experiences", priority: 0.7, freq: "monthly" },
    { path: "/contact", priority: 0.6, freq: "monthly" },
    { path: "/privacy", priority: 0.2, freq: "yearly" },
    { path: "/terms", priority: 0.2, freq: "yearly" },
  ];
  return pages.map((p) => ({ url: `${site}${p.path}`, changeFrequency: p.freq, priority: p.priority }));
}
