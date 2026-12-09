import Link from "next/link";
import type { ArticleCard } from "@/lib/content";
import { timeAgo, formatDate, compactNumber } from "@/lib/format";

/* eslint-disable @next/next/no-img-element */
export function Img({ src, alt, className = "", eager = false }: { src?: string | null; alt: string; className?: string; eager?: boolean }) {
  if (!src) return <div className={`bg-gradient-to-br from-slate-200 to-slate-300 ${className}`} aria-hidden />;
  return <img src={src} alt={alt} className={`object-cover ${className}`} loading={eager ? "eager" : "lazy"} decoding="async" fetchPriority={eager ? "high" : "auto"} />;
}

export function CatLabel({ c }: { c?: { name: string; slug: string; color: string | null } | null }) {
  if (!c) return null;
  return <span className="text-[11px] font-bold uppercase tracking-wide" style={{ color: c.color || "var(--color-primary)" }}>{c.name}</span>;
}

function Flags({ a }: { a: ArticleCard }) {
  return (
    <>
      {a.isBreaking && <span className="mr-1 rounded bg-brand-accent px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">Son dakika</span>}
      {a.isSponsored && <span className="mr-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-800">Sponsorlu</span>}
      {a.videoUrl && <span className="mr-1 rounded bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold text-white">▶ Video</span>}
    </>
  );
}

export const href = (a: { slug: string }) => `/haber/${a.slug}`;

/** Büyük görselli kart (başlık görselin üzerinde) */
export function OverlayCard({ a, className = "", eager = false, big = false }: { a: ArticleCard; className?: string; eager?: boolean; big?: boolean }) {
  return (
    <Link href={href(a)} className={`group relative block overflow-hidden rounded-[var(--radius)] bg-slate-900 ${className}`}>
      <Img src={a.headlineImage || a.coverImage} alt={a.coverAlt || a.title} eager={eager} className="absolute inset-0 h-full w-full opacity-90 transition duration-500 group-hover:scale-105" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-4">
        <div className="mb-1"><Flags a={a} />{a.category && <span className="text-[11px] font-bold uppercase text-white/80">{a.category.name}</span>}</div>
        <h3 className={`font-site-heading font-bold leading-tight text-white ${big ? "text-2xl md:text-3xl" : "text-base md:text-lg"}`}>{a.headlineTitle || a.title}</h3>
      </div>
    </Link>
  );
}

/** Görsel üstte, başlık altta */
export function StackCard({ a, showSummary = false }: { a: ArticleCard; showSummary?: boolean }) {
  return (
    <Link href={href(a)} className="group block">
      <div className="relative aspect-[16/9] overflow-hidden rounded-[var(--radius)]">
        <Img src={a.coverImage} alt={a.coverAlt || a.title} className="h-full w-full transition duration-500 group-hover:scale-105" />
        {a.videoUrl && <span className="absolute left-2 top-2 rounded-full bg-black/70 px-2 py-1 text-xs text-white">▶</span>}
      </div>
      <div className="mt-2"><Flags a={a} /><CatLabel c={a.category} /></div>
      <h3 className="font-site-heading mt-0.5 line-clamp-3 font-bold leading-snug text-slate-900 group-hover:text-brand">{a.title}</h3>
      {showSummary && a.summary && <p className="mt-1 line-clamp-2 text-sm text-slate-600">{a.summary}</p>}
      <p className="mt-1 text-xs text-slate-400">{timeAgo(a.publishedAt)}</p>
    </Link>
  );
}

/** Küçük yatay kart (liste) */
export function RowCard({ a, n }: { a: ArticleCard; n?: number }) {
  return (
    <Link href={href(a)} className="group flex gap-3 py-2">
      {n !== undefined ? (
        <span className="w-8 shrink-0 text-3xl font-black leading-none text-slate-200 group-hover:text-brand-accent">{n}</span>
      ) : (
        <Img src={a.coverImage} alt={a.coverAlt || a.title} className="h-16 w-24 shrink-0 rounded-[var(--radius)]" />
      )}
      <div className="min-w-0">
        <h4 className="line-clamp-3 text-sm font-semibold leading-snug text-slate-800 group-hover:text-brand">{a.title}</h4>
        <p className="mt-0.5 text-[11px] text-slate-400">{a.category?.name ? `${a.category.name} · ` : ""}{timeAgo(a.publishedAt)}</p>
      </div>
    </Link>
  );
}

/** Kategori / arama listelerinde kullanılan geniş satır */
export function WideCard({ a }: { a: ArticleCard }) {
  return (
    <Link href={href(a)} className="group flex flex-col gap-3 border-b border-slate-100 py-4 sm:flex-row">
      <Img src={a.coverImage} alt={a.coverAlt || a.title} className="aspect-[16/9] w-full shrink-0 rounded-[var(--radius)] sm:w-64" />
      <div>
        <div><Flags a={a} /><CatLabel c={a.category} /></div>
        <h3 className="font-site-heading text-lg font-bold leading-snug group-hover:text-brand">{a.title}</h3>
        {a.summary && <p className="mt-1 line-clamp-2 text-sm text-slate-600">{a.summary}</p>}
        <p className="mt-1 text-xs text-slate-400">{formatDate(a.publishedAt)}{a.author ? ` · ${a.author.name}` : ""}</p>
      </div>
    </Link>
  );
}

export type VideoCardData = { id: string; title: string; slug: string; thumbnail: string | null; publishedAt: Date | null; viewCount: number; duration: string | null; category: { name: string } | null };
export function VideoCard({ v, dark = false }: { v: VideoCardData; dark?: boolean }) {
  return (
    <Link href={`/video/${v.slug}`} className="group block">
      <div className="relative aspect-video overflow-hidden rounded-[var(--radius)] bg-black">
        <Img src={v.thumbnail} alt={v.title} className="h-full w-full opacity-90 transition group-hover:scale-105" />
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-lg text-slate-900 shadow-lg transition group-hover:scale-110">▶</span>
        </span>
        {v.duration && <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 text-xs text-white">{v.duration}</span>}
      </div>
      <h3 className={`mt-2 line-clamp-2 text-sm font-semibold leading-snug ${dark ? "text-white" : "text-slate-900"} group-hover:underline`}>{v.title}</h3>
      <p className={`text-xs ${dark ? "text-white/60" : "text-slate-400"}`}>{compactNumber(v.viewCount)} izlenme · {timeAgo(v.publishedAt)}</p>
    </Link>
  );
}

export function SectionTitle({ title, href: more, accent, dark = false }: { title: string; href?: string; accent?: string | null; dark?: boolean }) {
  return (
    <div className={`mb-4 flex items-end justify-between border-b-2 ${dark ? "border-white/20" : "border-slate-200"}`}>
      <h2 className={`-mb-0.5 border-b-2 pb-2 text-lg font-extrabold uppercase tracking-tight ${dark ? "text-white" : "text-slate-900"}`} style={{ borderColor: accent || "var(--color-accent)" }}>{title}</h2>
      {more && <Link href={more} className={`pb-2 text-xs font-semibold ${dark ? "text-white/70" : "text-slate-500"} hover:underline`}>Tümü →</Link>}
    </div>
  );
}
