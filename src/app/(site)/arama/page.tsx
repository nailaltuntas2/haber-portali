import Link from "next/link";
import { db } from "@/lib/db";
import { cardSelect, videoCardSelect } from "@/lib/content";
import { WideCard, VideoCard } from "@/components/site/cards";
import { Pager } from "@/components/site/list-page";
import { fromLocalInput } from "@/lib/format";
import type { Prisma } from "@prisma/client";

export const metadata = { title: "Arama", robots: { index: false, follow: true } };
const PER = 20;
type SP = { q?: string; kategori?: string; yazar?: string; baslangic?: string; bitis?: string; tur?: string; alan?: string; sayfa?: string };

export default async function SearchPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = (sp.q || "").trim().slice(0, 100);
  const page = Math.max(1, Number(sp.sayfa) || 1);
  const [cats, authors] = await Promise.all([
    db.category.findMany({ where: { isActive: true }, orderBy: { order: "asc" }, select: { id: true, name: true, parentId: true } }),
    db.user.findMany({ where: { articles: { some: { status: "PUBLISHED" } } }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  const hasQuery = !!(q || sp.kategori || sp.yazar || sp.baslangic || sp.bitis);
  const from = sp.baslangic ? fromLocalInput(`${sp.baslangic}T00:00`) : null;
  const to = sp.bitis ? fromLocalInput(`${sp.bitis}T23:59`) : null;

  let articles: Awaited<ReturnType<typeof db.article.findMany<{ select: typeof cardSelect }>>> = [];
  let videos: Awaited<ReturnType<typeof db.video.findMany<{ select: typeof videoCardSelect }>>> = [];
  if (hasQuery) {
    if (sp.tur !== "video") {
      const textCond: Prisma.ArticleWhereInput[] = !q ? [] : sp.alan === "baslik"
        ? [{ title: { contains: q, mode: "insensitive" } }]
        : [{ title: { contains: q, mode: "insensitive" } }, { summary: { contains: q, mode: "insensitive" } }, { content: { contains: q, mode: "insensitive" } }, { tags: { some: { tag: { name: { contains: q, mode: "insensitive" } } } } }];
      articles = await db.article.findMany({
        where: {
          status: "PUBLISHED",
          publishedAt: { lte: to && to < new Date() ? to : new Date(), ...(from ? { gte: from } : {}) },
          ...(textCond.length ? { OR: textCond } : {}),
          ...(sp.kategori ? { AND: [{ OR: [{ categoryId: sp.kategori }, { subcategoryId: sp.kategori }, { category: { parentId: sp.kategori } }] }] } : {}),
          ...(sp.yazar ? { authorId: sp.yazar } : {}),
        },
        orderBy: { publishedAt: "desc" }, skip: (page - 1) * PER, take: PER + 1, select: cardSelect,
      });
    }
    if (sp.tur !== "haber" && q) {
      videos = await db.video.findMany({
        where: { status: "PUBLISHED", OR: [{ title: { contains: q, mode: "insensitive" } }, { description: { contains: q, mode: "insensitive" } }], ...(sp.kategori ? { categoryId: sp.kategori } : {}) },
        orderBy: { publishedAt: "desc" }, take: sp.tur === "video" ? 24 : 6, select: videoCardSelect,
      });
    }
  }
  const qs = new URLSearchParams(Object.entries(sp).filter(([k, v]) => v && k !== "sayfa") as [string, string][]).toString();
  const input = "rounded-lg border border-slate-300 px-3 py-2 text-sm";

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <h1 className="mb-4 font-site-heading text-3xl font-black">Arama</h1>
      <form className="grid gap-2 rounded-[var(--radius)] border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-4" role="search">
        <input name="q" defaultValue={q} placeholder="Aranacak kelime…" aria-label="Aranacak kelime" className={`${input} sm:col-span-2`} autoFocus={!q} />
        <select name="alan" defaultValue={sp.alan ?? ""} aria-label="Arama alanı" className={input}><option value="">Başlık ve metinde</option><option value="baslik">Yalnızca başlıkta</option></select>
        <select name="tur" defaultValue={sp.tur ?? ""} aria-label="İçerik türü" className={input}><option value="">Haber ve video</option><option value="haber">Yalnızca haber</option><option value="video">Yalnızca video</option></select>
        <select name="kategori" defaultValue={sp.kategori ?? ""} aria-label="Kategori" className={input}><option value="">Tüm kategoriler</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.parentId ? "— " : ""}{c.name}</option>)}</select>
        <select name="yazar" defaultValue={sp.yazar ?? ""} aria-label="Yazar" className={input}><option value="">Tüm yazarlar</option>{authors.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
        <label className="flex items-center gap-2 text-xs text-slate-600">Başlangıç <input type="date" name="baslangic" defaultValue={sp.baslangic} className={`${input} flex-1`} /></label>
        <label className="flex items-center gap-2 text-xs text-slate-600">Bitiş <input type="date" name="bitis" defaultValue={sp.bitis} className={`${input} flex-1`} /></label>
        <button className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white lg:col-span-4">Ara</button>
      </form>
      {hasQuery && (
        <div className="mt-6">
          {videos.length > 0 && (
            <section className="mb-8">
              <h2 className="mb-3 text-lg font-extrabold">Videolar</h2>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3">{videos.map((v) => <VideoCard key={v.id} v={v} />)}</div>
            </section>
          )}
          {sp.tur !== "video" && (
            <section>
              <h2 className="mb-1 text-lg font-extrabold">Haberler</h2>
              {!articles.length && <p className="py-6 text-slate-500">Sonuç bulunamadı. Farklı kelimelerle ya da daha geniş bir tarih aralığıyla tekrar deneyin.</p>}
              {articles.slice(0, PER).map((a) => <WideCard key={a.id} a={a} />)}
              <Pager page={page} hasNext={articles.length > PER} base={`/arama?${qs}`} />
            </section>
          )}
        </div>
      )}
      {!hasQuery && <p className="mt-6 text-sm text-slate-500">Başlık, metin, kategori, tarih ve yazara göre arama yapabilirsiniz. Videolar için <Link href="/video" className="underline">video sayfasına</Link> da göz atın.</p>}
    </div>
  );
}
