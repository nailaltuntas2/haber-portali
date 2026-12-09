import "server-only";
import { cache } from "react";
import { db } from "./db";
import type { Prisma } from "@prisma/client";
import { getSettings } from "./settings";

// --- İleri tarihli haberlerin otomatik yayına alınması -----------------------
// Her istekte en fazla 30 saniyede bir çalışır; ayrıca /api/cron/publish ile dışarıdan tetiklenebilir.
let lastRun = 0;
export async function publishDue(force = false) {
  if (!force && Date.now() - lastRun < 30_000) return 0;
  lastRun = Date.now();
  const res = await db.article.updateMany({
    where: { status: "SCHEDULED", publishedAt: { lte: new Date() }, aiAssisted: false },
    data: { status: "PUBLISHED" },
  });
  // Yapay zekâ destekli içerik editör onayı (approvedById) olmadan yayına girmez
  const res2 = await db.article.updateMany({
    where: { status: "SCHEDULED", publishedAt: { lte: new Date() }, aiAssisted: true, approvedById: { not: null } },
    data: { status: "PUBLISHED" },
  });
  return res.count + res2.count;
}

const published = (): Prisma.ArticleWhereInput => ({ status: "PUBLISHED", publishedAt: { lte: new Date() } });

export const cardSelect = {
  id: true, title: true, slug: true, summary: true, coverImage: true, coverAlt: true, publishedAt: true, type: true,
  isBreaking: true, isSponsored: true, viewCount: true, videoUrl: true, headlineImage: true, headlineTitle: true,
  category: { select: { name: true, slug: true, color: true } },
  author: { select: { name: true, slug: true, avatarUrl: true, title: true } },
} satisfies Prisma.ArticleSelect;
export type ArticleCard = Prisma.ArticleGetPayload<{ select: typeof cardSelect }>;

export async function getHeadlines(count?: number): Promise<ArticleCard[]> {
  const s = await getSettings();
  const n = count ?? s.headline.count;
  if (s.headline.mode === "manual") {
    const manual = await db.article.findMany({ where: { ...published(), isHeadline: true }, orderBy: [{ headlineOrder: "asc" }, { publishedAt: "desc" }], take: n, select: cardSelect });
    if (manual.length) return manual;
  }
  return db.article.findMany({
    where: { ...published(), type: "NEWS", ...(s.headline.autoOnlyWithImage ? { coverImage: { not: null } } : {}) },
    orderBy: { publishedAt: "desc" }, take: n, select: cardSelect,
  });
}

export async function getLatest(take = 10, exclude: string[] = [], where: Prisma.ArticleWhereInput = {}) {
  return db.article.findMany({ where: { ...published(), type: { not: "COLUMN" }, id: { notIn: exclude }, ...where }, orderBy: { publishedAt: "desc" }, take, select: cardSelect });
}

export async function getBreaking(take = 10, hours = 24) {
  return db.article.findMany({
    where: { ...published(), isBreaking: true, publishedAt: { lte: new Date(), gte: new Date(Date.now() - hours * 3600_000) } },
    orderBy: { publishedAt: "desc" }, take, select: cardSelect,
  });
}

export async function getMostRead(take = 10, days = 7) {
  return db.article.findMany({
    where: { ...published(), publishedAt: { lte: new Date(), gte: new Date(Date.now() - days * 86400_000) } },
    orderBy: { viewCount: "desc" }, take, select: cardSelect,
  });
}

export async function getFeatured(take = 6) {
  const f = await db.article.findMany({ where: { ...published(), isFeatured: true }, orderBy: { publishedAt: "desc" }, take, select: cardSelect });
  if (f.length >= take) return f;
  const more = await getLatest(take - f.length, f.map((a) => a.id), { coverImage: { not: null } });
  return [...f, ...more];
}

export async function getTodayHighlights(take = 4) {
  return db.article.findMany({
    where: { ...published(), publishedAt: { lte: new Date(), gte: new Date(Date.now() - 86400_000) }, type: "NEWS" },
    orderBy: [{ viewCount: "desc" }], take, select: cardSelect,
  }).then(async (r) => (r.length ? r : getMostRead(take, 30)));
}

export async function categoryIds(id: string) {
  const kids = await db.category.findMany({ where: { parentId: id }, select: { id: true } });
  return [id, ...kids.map((k) => k.id)];
}

export async function getByCategory(categoryId: string, take = 6, skip = 0) {
  const ids = await categoryIds(categoryId);
  return db.article.findMany({
    where: { ...published(), OR: [{ categoryId: { in: ids } }, { subcategoryId: { in: ids } }], type: { not: "COLUMN" } },
    orderBy: { publishedAt: "desc" }, take, skip, select: cardSelect,
  });
}

export async function getSpecial(take = 3) {
  return db.article.findMany({ where: { ...published(), OR: [{ isSpecial: true }, { type: { in: ["SPECIAL_FILE", "INTERVIEW"] } }] }, orderBy: { publishedAt: "desc" }, take, select: cardSelect });
}

export async function getColumnists(take = 20) {
  const users = await db.user.findMany({
    where: { showAsColumnist: true },
    orderBy: { columnistOrder: "asc" }, take,
    select: {
      id: true, name: true, slug: true, avatarUrl: true, title: true,
      articles: { where: { ...published(), type: "COLUMN" }, orderBy: { publishedAt: "desc" }, take: 1, select: { title: true, slug: true, publishedAt: true } },
    },
  });
  return users;
}

export const videoCardSelect = {
  id: true, title: true, slug: true, thumbnail: true, provider: true, publishedAt: true, viewCount: true, duration: true,
  category: { select: { name: true, slug: true } },
} satisfies Prisma.VideoSelect;

export async function getVideos(take = 8, where: Prisma.VideoWhereInput = {}, orderBy: Prisma.VideoOrderByWithRelationInput[] = [{ order: "asc" }, { publishedAt: "desc" }]) {
  return db.video.findMany({ where: { status: "PUBLISHED", ...where }, orderBy, take, select: videoCardSelect });
}

export async function getGalleries(take = 8) {
  return db.gallery.findMany({
    where: { isPublished: true }, orderBy: { publishedAt: "desc" }, take,
    select: { id: true, title: true, slug: true, coverImage: true, publishedAt: true, _count: { select: { images: true } } },
  });
}

export const getMenu = cache(async (location: "HEADER" | "FOOTER" | "MOBILE_BOTTOM") => {
  const items = await db.menuItem.findMany({
    where: { location, isActive: true, parentId: null },
    orderBy: { order: "asc" },
    include: {
      category: { select: { slug: true, isActive: true } },
      children: { where: { isActive: true }, orderBy: { order: "asc" }, include: { category: { select: { slug: true, isActive: true } } } },
    },
  });
  type MI = (typeof items)[number];
  const href = (i: Pick<MI, "url" | "category">) => (i.category ? `/${i.category.slug}` : i.url || "#");
  return items
    .filter((i) => !i.category || i.category.isActive)
    .map((i) => ({
      id: i.id, label: i.label, href: href(i), icon: i.icon, newTab: i.openInNewTab, highlight: i.highlight,
      children: i.children.filter((c) => !c.category || c.category.isActive).map((c) => ({ id: c.id, label: c.label, href: href(c), newTab: c.openInNewTab })),
    }));
});

export type MenuEntry = Awaited<ReturnType<typeof getMenu>>[number];

export const getFooterPages = cache(async () =>
  db.page.findMany({ where: { isActive: true, showInFooter: true }, orderBy: { order: "asc" }, select: { title: true, slug: true } }),
);

export const getFooterCategories = cache(async () =>
  db.category.findMany({ where: { isActive: true, parentId: null }, orderBy: { order: "asc" }, select: { name: true, slug: true } }),
);

/** Yerleşime göre etkin reklamı getirir (tarih aralığı, kategori ve öncelik dikkate alınır). */
export async function getAd(placement: string, categoryId?: string | null) {
  const now = new Date();
  const ads = await db.adSlot.findMany({
    where: {
      placement, isActive: true,
      AND: [
        { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
        { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
        { OR: [{ categoryId: null }, ...(categoryId ? [{ categoryId }] : [])] },
      ],
    },
    orderBy: [{ priority: "desc" }, { updatedAt: "desc" }],
    take: 5,
  });
  // Kategoriye özel reklam varsa öncelikli
  return ads.find((a) => a.categoryId && a.categoryId === categoryId) ?? ads[0] ?? null;
}
export type Ad = NonNullable<Awaited<ReturnType<typeof getAd>>>;

export function articleUrl(a: { slug: string }) {
  return `/haber/${a.slug}`;
}
