import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";

const esc = (s: string) => s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!);

export async function GET() {
  const s = await getSettings();
  const base = s.general.siteUrl.replace(/\/$/, "");
  const items = await db.article.findMany({ where: { status: "PUBLISHED", publishedAt: { lte: new Date() } }, orderBy: { publishedAt: "desc" }, take: 50, select: { slug: true, title: true, summary: true, publishedAt: true, coverImage: true, category: { select: { name: true } } } });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
<channel>
  <title>${esc(s.general.siteName)}</title><link>${base}</link><description>${esc(s.seo.defaultDescription)}</description><language>tr</language>
  <atom:link href="${base}/rss.xml" rel="self" type="application/rss+xml" />
${items.map((a) => `  <item><title>${esc(a.title)}</title><link>${base}/haber/${esc(a.slug)}</link><guid>${base}/haber/${esc(a.slug)}</guid><pubDate>${a.publishedAt!.toUTCString()}</pubDate>${a.category ? `<category>${esc(a.category.name)}</category>` : ""}<description>${esc(a.summary || "")}</description>${a.coverImage ? `<media:content url="${esc(a.coverImage.startsWith("http") ? a.coverImage : base + a.coverImage)}" medium="image" />` : ""}</item>`).join("\n")}
</channel></rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=300" } });
}
