import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { getVideos, cardSelect, getAd } from "@/lib/content";
import { VideoCard, RowCard } from "@/components/site/cards";
import { VideoPlayer } from "@/components/site/video-player";
import { ShareButtons } from "@/components/site/share";
import { ViewTracker } from "@/components/site/tracker";
import { AdSlot } from "@/components/site/ad-slot";
import { JsonLd } from "@/components/site/json-ld";
import { formatDate, compactNumber } from "@/lib/format";
import { PROVIDER_LABEL } from "@/lib/video";

const load = cache((slug: string) => db.video.findFirst({ where: { slug: decodeURIComponent(slug), status: "PUBLISHED" }, include: { category: true, article: { select: cardSelect } } }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const v = await load((await params).slug);
  if (!v) return { title: "Video bulunamadı" };
  return {
    title: `${v.title} - Video`, description: v.description?.slice(0, 160),
    alternates: { canonical: `/video/${v.slug}` },
    openGraph: { type: "video.other", title: v.title, description: v.description?.slice(0, 200), images: v.thumbnail ? [v.thumbnail] : undefined },
    twitter: { card: "summary_large_image", title: v.title, images: v.thumbnail ? [v.thumbnail] : undefined },
  };
}

export default async function VideoPage({ params }: { params: Promise<{ slug: string }> }) {
  const v = await load((await params).slug);
  if (!v) notFound();
  const base = (await getSettings()).general.siteUrl.replace(/\/$/, "");
  const [similar, popular, latest, relatedNews, preroll] = await Promise.all([
    getVideos(6, { id: { not: v.id }, ...(v.categoryId ? { categoryId: v.categoryId } : {}) }, [{ publishedAt: "desc" }]),
    getVideos(5, { id: { not: v.id } }, [{ viewCount: "desc" }]),
    getVideos(5, { id: { not: v.id } }, [{ publishedAt: "desc" }]),
    db.article.findMany({ where: { status: "PUBLISHED", publishedAt: { lte: new Date() }, OR: [...(v.articleId ? [{ id: v.articleId }] : []), ...(v.categoryId ? [{ categoryId: v.categoryId }] : [])] }, orderBy: { publishedAt: "desc" }, take: 5, select: cardSelect }),
    v.provider === "UPLOAD" ? getAd("video_preroll", v.categoryId) : Promise.resolve(null),
  ]);
  const abs = (u?: string | null) => (u ? (u.startsWith("http") ? u : base + u) : undefined);
  return (
    <div className="bg-slate-950 text-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <VideoPlayer provider={v.provider} embedUrl={v.embedUrl} src={v.sourceUrl} title={v.title} poster={v.thumbnail}
            preroll={preroll && preroll.type === "VIDEO" && preroll.videoUrl ? { id: preroll.id, videoUrl: preroll.videoUrl, linkUrl: preroll.linkUrl, skipAfter: preroll.skipAfter } : null} />
          <h1 className="mt-4 font-site-heading text-2xl font-black md:text-3xl">{v.title}</h1>
          <p className="mt-2 text-sm text-white/60">
            {v.category && <Link href={`/video?kategori=${v.category.slug}`} className="font-semibold text-brand-accent">{v.category.name}</Link>}
            {" · "}{formatDate(v.publishedAt)} · {compactNumber(v.viewCount)} izlenme · Kaynak: {PROVIDER_LABEL[v.provider]}
          </p>
          <div className="mt-3"><ShareButtons url={`${base}/video/${v.slug}`} title={v.title} /></div>
          {v.description && <p className="mt-4 whitespace-pre-line text-white/80">{v.description}</p>}
          {v.licenseNote && <p className="mt-2 text-xs text-white/40">Lisans: {v.licenseNote}</p>}
          {similar.length > 0 && (
            <section className="mt-8">
              <h2 className="mb-3 text-lg font-extrabold uppercase">Benzer videolar</h2>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3">{similar.map((s) => <VideoCard key={s.id} v={s} dark />)}</div>
            </section>
          )}
        </div>
        <aside className="space-y-6">
          <AdSlot placement="sidebar" categoryId={v.categoryId} className="rounded bg-white p-2" />
          {relatedNews.length > 0 && (
            <div className="rounded-[var(--radius)] bg-white p-4 text-slate-900">
              <p className="mb-2 text-sm font-extrabold uppercase">İlgili haberler</p>
              {relatedNews.map((a) => <RowCard key={a.id} a={a} />)}
            </div>
          )}
          <div><p className="mb-3 text-sm font-extrabold uppercase">En çok izlenenler</p><div className="space-y-4">{popular.map((p) => <VideoCard key={p.id} v={p} dark />)}</div></div>
          <div><p className="mb-3 text-sm font-extrabold uppercase">Son eklenenler</p><div className="space-y-4">{latest.map((p) => <VideoCard key={p.id} v={p} dark />)}</div></div>
        </aside>
      </div>
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "VideoObject", name: v.title, description: v.description || v.title,
        thumbnailUrl: abs(v.thumbnail), uploadDate: (v.publishedAt ?? v.createdAt).toISOString(),
        ...(v.provider === "UPLOAD" ? { contentUrl: abs(v.sourceUrl) } : { embedUrl: v.embedUrl ?? undefined }),
        interactionStatistic: { "@type": "InteractionCounter", interactionType: { "@type": "WatchAction" }, userInteractionCount: v.viewCount },
      }} />
      <ViewTracker type="video" id={v.id} />
    </div>
  );
}
