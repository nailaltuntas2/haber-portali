import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (await getSettings()).general.siteUrl.replace(/\/$/, "");
  const abs = (u?: string | null) => (u ? (u.startsWith("http") ? u : base + u) : undefined);
  const [articles, cats, videos, galleries, authors, pages] = await Promise.all([
    db.article.findMany({ where: { status: "PUBLISHED", publishedAt: { lte: new Date() } }, orderBy: { publishedAt: "desc" }, take: 45000, select: { slug: true, updatedAt: true, coverImage: true } }),
    db.category.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }),
    db.video.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, updatedAt: true } }),
    db.gallery.findMany({ where: { isPublished: true }, select: { slug: true, updatedAt: true } }),
    db.user.findMany({ where: { showAsColumnist: true }, select: { slug: true, updatedAt: true } }),
    db.page.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }),
  ]);
  return [
    { url: base, changeFrequency: "always", priority: 1 },
    { url: `${base}/son-dakika`, changeFrequency: "always", priority: 0.9 },
    { url: `${base}/video`, changeFrequency: "hourly", priority: 0.8 },
    { url: `${base}/galeri`, changeFrequency: "daily", priority: 0.6 },
    { url: `${base}/yazarlar`, changeFrequency: "daily", priority: 0.6 },
    ...cats.map((c) => ({ url: `${base}/${c.slug}`, lastModified: c.updatedAt, changeFrequency: "hourly" as const, priority: 0.8 })),
    ...articles.map((a) => ({ url: `${base}/haber/${a.slug}`, lastModified: a.updatedAt, priority: 0.7, images: a.coverImage ? [abs(a.coverImage)!] : undefined })),
    ...videos.map((v) => ({ url: `${base}/video/${v.slug}`, lastModified: v.updatedAt, priority: 0.6 })),
    ...galleries.map((g) => ({ url: `${base}/galeri/${g.slug}`, lastModified: g.updatedAt, priority: 0.5 })),
    ...authors.map((u) => ({ url: `${base}/yazar/${u.slug}`, lastModified: u.updatedAt, priority: 0.4 })),
    ...pages.map((p) => ({ url: `${base}/sayfa/${p.slug}`, lastModified: p.updatedAt, priority: 0.2 })),
  ];
}
