import Link from "next/link";
import { db } from "@/lib/db";
import { getVideos } from "@/lib/content";
import { VideoCard } from "@/components/site/cards";
import { Pager } from "@/components/site/list-page";

export const metadata = { title: "Video Haberler", description: "En yeni ve en çok izlenen video haberler.", alternates: { canonical: "/video" } };
const PER = 24;
export default async function VideosPage({ searchParams }: { searchParams: Promise<{ sayfa?: string; kategori?: string; sirala?: string }> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.sayfa) || 1);
  const cats = await db.category.findMany({ where: { videos: { some: { status: "PUBLISHED" } } }, select: { id: true, name: true, slug: true } });
  const cat = cats.find((c) => c.slug === sp.kategori);
  const order = sp.sirala === "populer" ? [{ viewCount: "desc" as const }] : [{ publishedAt: "desc" as const }];
  const [items, featured] = await Promise.all([
    db.video.findMany({ where: { status: "PUBLISHED", ...(cat ? { categoryId: cat.id } : {}) }, orderBy: order, skip: (page - 1) * PER, take: PER + 1, select: { id: true, title: true, slug: true, thumbnail: true, publishedAt: true, viewCount: true, duration: true, category: { select: { name: true } } } }),
    page === 1 && !cat ? getVideos(1, { isFeatured: true }) : Promise.resolve([]),
  ]);
  const chip = (active: boolean) => `rounded-full px-3 py-1 text-xs font-semibold ${active ? "bg-brand text-white" : "bg-slate-100 hover:bg-slate-200"}`;
  const qs = (p: Record<string, string | undefined>) => "/video?" + new URLSearchParams(Object.entries({ kategori: sp.kategori, sirala: sp.sirala, ...p }).filter(([, v]) => v) as [string, string][]).toString();
  return (
    <div className="bg-slate-950 text-white">
      <div className="mx-auto max-w-7xl px-4 py-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <h1 className="font-site-heading text-3xl font-black">Video</h1>
          <Link href="/video/paylas" className="rounded-full bg-brand-accent px-4 py-2 text-sm font-semibold">+ Video gönder</Link>
        </div>
        <div className="mb-6 flex flex-wrap gap-2">
          <Link href={qs({ kategori: undefined, sayfa: undefined })} className={chip(!cat)}>Tümü</Link>
          {cats.map((c) => <Link key={c.id} href={qs({ kategori: c.slug, sayfa: undefined })} className={chip(cat?.id === c.id)}>{c.name}</Link>)}
          <span className="mx-2 border-l border-white/20" />
          <Link href={qs({ sirala: undefined })} className={chip(sp.sirala !== "populer")}>En yeni</Link>
          <Link href={qs({ sirala: "populer" })} className={chip(sp.sirala === "populer")}>En çok izlenen</Link>
        </div>
        {featured[0] && <div className="mb-8 max-w-3xl"><VideoCard v={featured[0]} dark /></div>}
        {!items.length && <p className="text-white/60">Henüz video yok.</p>}
        <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">{items.slice(0, PER).map((v) => <VideoCard key={v.id} v={v} dark />)}</div>
        <div className="[&_a]:text-white"><Pager page={page} hasNext={items.length > PER} base={qs({ sayfa: undefined })} /></div>
      </div>
    </div>
  );
}
