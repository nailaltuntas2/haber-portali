import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";

// Google News site haritası: son 48 saatte yayınlanan haberler (en fazla 1000)
const esc = (s: string) => s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!);

export async function GET() {
  const s = await getSettings();
  const base = s.general.siteUrl.replace(/\/$/, "");
  const items = await db.article.findMany({
    where: { status: "PUBLISHED", publishedAt: { lte: new Date(), gte: new Date(Date.now() - 48 * 3600_000) }, isSponsored: false },
    orderBy: { publishedAt: "desc" }, take: 1000, select: { slug: true, title: true, publishedAt: true, tags: { select: { tag: { select: { name: true } } } } },
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${items.map((a) => `  <url>
    <loc>${base}/haber/${esc(a.slug)}</loc>
    <news:news>
      <news:publication><news:name>${esc(s.seo.newsPublicationName || s.general.siteName)}</news:name><news:language>${esc(s.seo.newsLanguage || "tr")}</news:language></news:publication>
      <news:publication_date>${a.publishedAt!.toISOString()}</news:publication_date>
      <news:title>${esc(a.title)}</news:title>${a.tags.length ? `\n      <news:keywords>${esc(a.tags.map((t) => t.tag.name).join(", "))}</news:keywords>` : ""}
    </news:news>
  </url>`).join("\n")}
</urlset>`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=300" } });
}
