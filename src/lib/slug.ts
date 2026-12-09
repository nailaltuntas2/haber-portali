import slugify from "slugify";

export function toSlug(input: string): string {
  return slugify(input, { lower: true, strict: true, locale: "tr", trim: true }).slice(0, 120) || "icerik";
}

/** Verilen tabloda benzersiz slug üretir. exists(slug) true dönerse sonuna -2, -3 ... ekler. */
export async function uniqueSlug(base: string, exists: (s: string) => Promise<boolean>): Promise<string> {
  const root = toSlug(base);
  let candidate = root;
  for (let i = 2; await exists(candidate); i++) candidate = `${root}-${i}`;
  return candidate;
}

/** Kök seviyede kategori adresleriyle çakışmaması gereken yollar */
export const RESERVED_SLUGS = new Set([
  "admin", "api", "haber", "video", "videolar", "galeri", "foto-galeri", "yazar", "yazarlar", "kose-yazarlari",
  "arama", "son-dakika", "sayfa", "favoriler", "bulten", "ozel-haberler", "uploads", "media", "sitemap.xml",
  "news-sitemap.xml", "robots.txt", "rss.xml", "manifest.webmanifest", "etiket", "_next", "favicon.ico",
]);
