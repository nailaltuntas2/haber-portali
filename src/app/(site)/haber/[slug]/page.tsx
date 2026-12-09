import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { getCurrentUser, can } from "@/lib/auth";
import { cardSelect, getMostRead, getLatest } from "@/lib/content";
import { parseVideoUrl } from "@/lib/video";
import { stripHtml } from "@/lib/sanitize";
import { formatDate } from "@/lib/format";
import { Img, RowCard, StackCard, CatLabel } from "@/components/site/cards";
import { ShareButtons } from "@/components/site/share";
import { FavoriteButton } from "@/components/site/favorite";
import { ViewTracker } from "@/components/site/tracker";
import { CommentForm } from "@/components/site/forms";
import { AdSlot } from "@/components/site/ad-slot";
import { VideoPlayer } from "@/components/site/video-player";
import { JsonLd } from "@/components/site/json-ld";

/* eslint-disable @next/next/no-img-element */
const load = cache(async (slug: string) =>
  db.article.findUnique({
    where: { slug: decodeURIComponent(slug) },
    include: {
      category: { select: { id: true, name: true, slug: true, color: true, parent: { select: { name: true, slug: true } } } },
      subcategory: { select: { name: true, slug: true } },
      author: { select: { name: true, slug: true, avatarUrl: true, title: true, showAsColumnist: true } },
      tags: { include: { tag: true } },
      images: { orderBy: { order: "asc" } },
      galleries: { where: { isPublished: true }, select: { slug: true, title: true, coverImage: true } },
      videos: { where: { status: "PUBLISHED" }, select: { slug: true, title: true, thumbnail: true } },
    },
  }),
);

async function visible(slug: string, preview: boolean) {
  const a = await load(slug);
  if (!a) return null;
  const live = a.status === "PUBLISHED" && a.publishedAt && a.publishedAt <= new Date();
  if (live) return a;
  if (preview) {
    const u = await getCurrentUser();
    if (u && (can(u, "article.edit_all") || a.createdById === u.id || a.authorId === u.id)) return a;
  }
  return null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const a = await load(slug);
  if (!a || a.status !== "PUBLISHED") return { title: "Haber bulunamadı", robots: { index: false } };
  const s = await getSettings();
  const desc = a.seoDescription || a.summary || stripHtml(a.content).slice(0, 160);
  const img = a.socialImage || a.coverImage || s.seo.ogImage || undefined;
  return {
    title: a.seoTitle || a.title,
    description: desc,
    keywords: a.seoKeywords || a.tags.map((t) => t.tag.name).join(", ") || undefined,
    alternates: { canonical: `/haber/${a.slug}` },
    authors: a.author ? [{ name: a.author.name, url: `/yazar/${a.author.slug}` }] : undefined,
    openGraph: {
      type: "article", title: a.socialTitle || a.title, description: a.socialDescription || desc, url: `/haber/${a.slug}`,
      images: img ? [{ url: img, alt: a.coverAlt || a.title }] : undefined,
      publishedTime: a.publishedAt?.toISOString(), modifiedTime: (a.contentUpdatedAt ?? a.updatedAt).toISOString(),
      section: a.category?.name, tags: a.tags.map((t) => t.tag.name),
    },
    twitter: { card: "summary_large_image", title: a.socialTitle || a.title, description: a.socialDescription || desc, images: img ? [img] : undefined },
  };
}

function withInlineAd(html: string, ad: React.ReactNode) {
  // 3. paragraftan sonra haber içi reklam
  const parts = html.split(/(?<=<\/p>)/);
  if (parts.length < 5) return <><div className="prose-article" dangerouslySetInnerHTML={{ __html: html }} />{ad}</>;
  return (
    <>
      <div className="prose-article" dangerouslySetInnerHTML={{ __html: parts.slice(0, 3).join("") }} />
      {ad}
      <div className="prose-article" dangerouslySetInnerHTML={{ __html: parts.slice(3).join("") }} />
    </>
  );
}

export default async function ArticlePage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ onizleme?: string }> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const a = await visible(slug, sp.onizleme === "1");
  if (!a) notFound();
  const s = await getSettings();
  const base = s.general.siteUrl.replace(/\/$/, "");
  const url = `${base}/haber/${a.slug}`;
  const abs = (u?: string | null) => (u ? (u.startsWith("http") ? u : base + u) : undefined);

  const tagIds = a.tags.map((t) => t.tagId);
  const [related, comments, mostRead, latest] = await Promise.all([
    db.article.findMany({
      where: { status: "PUBLISHED", publishedAt: { lte: new Date() }, id: { not: a.id }, OR: [{ categoryId: a.categoryId ?? undefined }, ...(tagIds.length ? [{ tags: { some: { tagId: { in: tagIds } } } }] : [])] },
      orderBy: { publishedAt: "desc" }, take: 6, select: cardSelect,
    }),
    db.comment.findMany({ where: { articleId: a.id, status: "APPROVED", parentId: null }, orderBy: { createdAt: "desc" }, take: 100, include: { replies: { where: { status: "APPROVED" }, orderBy: { createdAt: "asc" } } } }),
    getMostRead(6),
    getLatest(6, [a.id]),
  ]);
  const video = a.videoUrl ? parseVideoUrl(a.videoUrl) : null;
  const crumbs = [
    { name: "Ana Sayfa", url: base },
    ...(a.category?.parent ? [{ name: a.category.parent.name, url: `${base}/${a.category.parent.slug}` }] : []),
    ...(a.category ? [{ name: a.category.name, url: `${base}/${a.category.slug}` }] : []),
    { name: a.title, url },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      {a.status !== "PUBLISHED" && <p className="mb-4 rounded-lg bg-amber-100 px-4 py-2 text-sm font-semibold text-amber-900">Önizleme: bu haber yayında değil ({a.status}).</p>}
      <nav aria-label="Konum" className="mb-3 text-xs text-slate-500">
        <ol className="flex flex-wrap gap-1">
          {crumbs.slice(0, -1).map((c, i) => <li key={i}><Link href={c.url.replace(base, "") || "/"} className="hover:text-brand">{c.name}</Link> ›</li>)}
        </ol>
      </nav>
      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <article className="min-w-0">
          <header>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <CatLabel c={a.category} />
              {a.type === "COLUMN" && <span className="text-xs font-bold uppercase text-violet-700">Köşe yazısı</span>}
              {a.isBreaking && <span className="rounded bg-brand-accent px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">Son dakika</span>}
              {a.isSponsored && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-800">Sponsorlu içerik</span>}
            </div>
            <h1 className="font-site-heading text-2xl font-black leading-tight text-slate-950 md:text-4xl">{a.title}</h1>
            {a.summary && <p className="mt-3 text-lg font-medium leading-relaxed text-slate-700">{a.summary}</p>}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-y border-slate-200 py-3">
              <div className="flex items-center gap-3 text-sm">
                {a.author && (
                  <Link href={`/yazar/${a.author.slug}`} className="flex items-center gap-2">
                    {a.author.avatarUrl && <img src={a.author.avatarUrl} alt="" className="h-9 w-9 rounded-full object-cover" />}
                    <span className="font-semibold">{a.author.name}</span>
                  </Link>
                )}
                <span className="text-slate-500">
                  <time dateTime={a.publishedAt?.toISOString()}>{formatDate(a.publishedAt)}</time>
                  {a.contentUpdatedAt && <> · Güncelleme: <time dateTime={a.contentUpdatedAt.toISOString()}>{formatDate(a.contentUpdatedAt)}</time></>}
                </span>
              </div>
              <FavoriteButton id={a.id} />
            </div>
            <div className="mt-3"><ShareButtons url={url} title={a.title} /></div>
          </header>

          <div className="my-6">
            {video ? (
              <VideoPlayer provider={video.provider} embedUrl={video.embedUrl} src={video.sourceUrl} title={a.title} poster={a.coverImage} />
            ) : a.coverImage ? (
              <figure>
                <Img src={a.coverImage} alt={a.coverAlt || a.title} eager className="aspect-[16/9] w-full rounded-[var(--radius)]" />
                {a.coverAlt && <figcaption className="mt-1 text-xs text-slate-500">{a.coverAlt}</figcaption>}
              </figure>
            ) : null}
          </div>

          {withInlineAd(a.content, <AdSlot placement="article_inline" categoryId={a.categoryId} className="my-6" />)}

          {a.images.length > 0 && (
            <div className="my-8 space-y-6">
              {a.images.map((im) => (
                <figure key={im.id}>
                  <Img src={im.url} alt={im.alt || im.caption || a.title} className="w-full rounded-[var(--radius)]" />
                  {im.caption && <figcaption className="mt-1 text-sm text-slate-600">{im.caption}</figcaption>}
                </figure>
              ))}
            </div>
          )}
          {(a.galleries.length > 0 || a.videos.length > 0) && (
            <div className="my-6 grid gap-3 sm:grid-cols-2">
              {a.galleries.map((g) => <Link key={g.slug} href={`/galeri/${g.slug}`} className="flex items-center gap-3 rounded-lg border p-2 hover:bg-slate-50"><Img src={g.coverImage} alt="" className="h-14 w-20 rounded" /><span className="text-sm font-semibold">📷 {g.title}</span></Link>)}
              {a.videos.map((v) => <Link key={v.slug} href={`/video/${v.slug}`} className="flex items-center gap-3 rounded-lg border p-2 hover:bg-slate-50"><Img src={v.thumbnail} alt="" className="h-14 w-20 rounded" /><span className="text-sm font-semibold">▶ {v.title}</span></Link>)}
            </div>
          )}
          <div className="mt-6 space-y-3 border-t border-slate-200 pt-4 text-sm">
            {a.source && <p className="text-slate-500">Kaynak: <b>{a.source}</b></p>}
            {a.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {a.tags.map((t) => <Link key={t.tagId} href={`/etiket/${t.tag.slug}`} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200">#{t.tag.name}</Link>)}
              </div>
            )}
            <ShareButtons url={url} title={a.title} />
          </div>
          <AdSlot placement="article_bottom" categoryId={a.categoryId} className="my-8" />

          {related.length > 0 && (
            <section className="my-8">
              <h2 className="mb-4 text-lg font-extrabold uppercase">İlgili haberler</h2>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3">{related.map((r) => <StackCard key={r.id} a={r} />)}</div>
            </section>
          )}

          {s.comments.enabled && a.allowComments && (
            <section id="yorumlar" className="my-8 rounded-[var(--radius)] border border-slate-200 p-4 md:p-6">
              <h2 className="mb-4 text-lg font-extrabold">Yorumlar ({comments.length})</h2>
              <CommentForm articleId={a.id} />
              <ul className="mt-6 space-y-4">
                {comments.map((c) => (
                  <li key={c.id} className="border-t border-slate-100 pt-4">
                    <p className="text-sm"><b>{c.name}</b> <span className="text-xs text-slate-400">{formatDate(c.createdAt)}</span></p>
                    <p className="mt-1 whitespace-pre-line text-sm text-slate-800">{c.content}</p>
                    {c.replies.map((r) => (
                      <div key={r.id} className="ml-6 mt-3 border-l-2 border-slate-200 pl-3">
                        <p className="text-sm"><b>{r.name}</b> <span className="text-xs text-slate-400">{formatDate(r.createdAt)}</span></p>
                        <p className="mt-1 whitespace-pre-line text-sm">{r.content}</p>
                      </div>
                    ))}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>

        <aside className="space-y-6">
          <AdSlot placement="sidebar" categoryId={a.categoryId} />
          <div className="rounded-[var(--radius)] border border-slate-200 p-4">
            <p className="mb-2 text-sm font-extrabold uppercase">En çok okunanlar</p>
            {mostRead.map((r, i) => <RowCard key={r.id} a={r} n={i + 1} />)}
          </div>
          <div className="rounded-[var(--radius)] border border-slate-200 p-4 lg:sticky lg:top-14">
            <p className="mb-2 text-sm font-extrabold uppercase">Son haberler</p>
            {latest.map((r) => <RowCard key={r.id} a={r} />)}
          </div>
        </aside>
      </div>

      <JsonLd data={{
        "@context": "https://schema.org", "@type": a.type === "COLUMN" ? "OpinionNewsArticle" : "NewsArticle",
        mainEntityOfPage: { "@type": "WebPage", "@id": url }, headline: a.title.slice(0, 110),
        description: a.seoDescription || a.summary || undefined,
        image: [a.coverImage, ...a.images.map((i) => i.url)].filter(Boolean).map((u) => abs(u)),
        datePublished: a.publishedAt?.toISOString(), dateModified: (a.contentUpdatedAt ?? a.updatedAt).toISOString(),
        author: a.author ? [{ "@type": "Person", name: a.author.name, url: `${base}/yazar/${a.author.slug}` }] : [{ "@type": "Organization", name: s.general.siteName }],
        publisher: { "@type": "Organization", name: s.general.siteName, logo: s.general.logoUrl ? { "@type": "ImageObject", url: abs(s.general.logoUrl) } : undefined },
        articleSection: a.category?.name, keywords: a.tags.map((t) => t.tag.name).join(", ") || undefined, isAccessibleForFree: true,
      }} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: c.url })) }} />
      {a.status === "PUBLISHED" && <ViewTracker type="article" id={a.id} />}
    </div>
  );
}
