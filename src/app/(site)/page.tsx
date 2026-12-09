import Link from "next/link";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import {
  getHeadlines, getLatest, getBreaking, getMostRead, getFeatured, getTodayHighlights, getByCategory, getSpecial,
  getColumnists, getVideos, getGalleries, type ArticleCard,
} from "@/lib/content";
import { OverlayCard, StackCard, RowCard, VideoCard, SectionTitle, Img } from "@/components/site/cards";
import { HeadlineSlider } from "@/components/site/headline-slider";
import { AdSlot } from "@/components/site/ad-slot";
import { AdCode } from "@/components/site/ad-code";
import { NewsletterForm } from "@/components/site/forms";
import { SocialIcons } from "@/components/site/social";
import { ViewTracker } from "@/components/site/tracker";
import { timeAgo } from "@/lib/format";
import type { HomeSection } from "@prisma/client";

/* eslint-disable @next/next/no-img-element */

function Articles({ items, layout }: { items: ArticleCard[]; layout: string }) {
  if (!items.length) return <p className="text-sm text-slate-400">Bu bölümde henüz içerik yok.</p>;
  if (layout === "big-left") {
    const [first, ...rest] = items;
    return (
      <div className="grid gap-5 lg:grid-cols-2">
        <OverlayCard a={first} big className="aspect-[4/3] lg:aspect-auto lg:min-h-[360px]" />
        <div className="grid gap-4 sm:grid-cols-2">{rest.slice(0, 4).map((a) => <StackCard key={a.id} a={a} />)}</div>
      </div>
    );
  }
  if (layout === "list" || layout === "numbered") {
    return <div className="grid gap-x-8 divide-y divide-slate-100 md:grid-cols-2 md:divide-y-0">{items.map((a, i) => <RowCard key={a.id} a={a} n={layout === "numbered" ? i + 1 : undefined} />)}</div>;
  }
  if (layout === "carousel") {
    return <div className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4">{items.map((a) => <div key={a.id} className="w-64 shrink-0 snap-start"><StackCard a={a} /></div>)}</div>;
  }
  return <div className="grid grid-cols-2 gap-4 md:gap-5 lg:grid-cols-4">{items.map((a) => <StackCard key={a.id} a={a} />)}</div>;
}

async function Section({ s, used }: { s: HomeSection & { category: { slug: string } | null }; used: Set<string> }) {
  const cfg = (s.config ?? {}) as { placement?: string; html?: string; moreLink?: string };
  const dark = s.background === "dark" || s.background === "brand";
  const wrap = (children: React.ReactNode, more?: string) => (
    <section className={s.background === "dark" ? "bg-slate-950 py-8" : s.background === "brand" ? "bg-brand py-8" : s.background === "tinted" ? "bg-slate-100 py-8" : "py-6"}>
      <div className="mx-auto max-w-7xl px-4">
        <SectionTitle title={s.title} href={cfg.moreLink || more} accent={s.accentColor} dark={dark} />
        {children}
      </div>
    </section>
  );
  const mark = (items: ArticleCard[]) => { items.forEach((a) => used.add(a.id)); return items; };

  switch (s.type) {
    case "HEADLINE": {
      const items = mark(await getHeadlines(s.itemCount));
      const side = mark(await getLatest(4, [...used]));
      if (!items.length) return null;
      return (
        <section className="py-4">
          <div className="mx-auto grid max-w-7xl gap-4 px-4 lg:grid-cols-[1fr_340px]">
            <HeadlineSlider items={items.map((a) => ({ id: a.id, slug: a.slug, title: a.headlineTitle || a.title, image: a.headlineImage || a.coverImage, category: a.category?.name ?? null, alt: a.coverAlt || a.title }))} />
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-1 lg:grid-rows-4">
              {side.map((a) => (
                <Link key={a.id} href={`/haber/${a.slug}`} className="group flex flex-col gap-2 lg:flex-row lg:items-center">
                  <Img src={a.coverImage} alt={a.coverAlt || a.title} className="aspect-video w-full shrink-0 rounded-[var(--radius)] lg:h-20 lg:w-32" />
                  <span className="line-clamp-3 text-sm font-bold leading-snug group-hover:text-brand">{a.title}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      );
    }
    case "TODAY_HIGHLIGHTS": {
      const items = mark(await getTodayHighlights(s.itemCount));
      if (!items.length) return null;
      return wrap(<div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{items.map((a, i) => <OverlayCard key={a.id} a={a} className="aspect-[4/3]" eager={i < 2} />)}</div>);
    }
    case "FEATURED_GRID":
      return wrap(<Articles items={mark(await getFeatured(s.itemCount))} layout={s.layout} />);
    case "LATEST": {
      const items = mark(await getLatest(s.itemCount, [...used]));
      if (s.layout === "list-sidebar") {
        const most = await getMostRead(6);
        return wrap(
          <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
            <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">{items.map((a) => <StackCard key={a.id} a={a} />)}</div>
            <aside className="space-y-6">
              <AdSlot placement="sidebar" />
              <div className="rounded-[var(--radius)] border border-slate-200 p-4">
                <p className="mb-2 text-sm font-extrabold uppercase">En çok okunanlar</p>
                {most.map((a, i) => <RowCard key={a.id} a={a} n={i + 1} />)}
              </div>
            </aside>
          </div>, "/son-dakika");
      }
      return wrap(<Articles items={items} layout={s.layout} />, "/son-dakika");
    }
    case "BREAKING_LIST": {
      const items = await getBreaking(s.itemCount, 48);
      if (!items.length) return null;
      return wrap(
        <ol className="grid gap-x-8 md:grid-cols-2">
          {items.map((a) => (
            <li key={a.id} className="border-b border-slate-100">
              <Link href={`/haber/${a.slug}`} className="flex gap-3 py-2.5 hover:text-brand">
                <span className="w-12 shrink-0 text-sm font-black text-brand-accent">{new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit" }).format(a.publishedAt!)}</span>
                <span className="text-sm font-semibold">{a.title}</span>
              </Link>
            </li>
          ))}
        </ol>, "/son-dakika");
    }
    case "MOST_READ":
      return wrap(<Articles items={await getMostRead(s.itemCount)} layout={s.layout === "grid" ? "grid" : "numbered"} />);
    case "CATEGORY": {
      if (!s.categoryId) return null;
      const items = mark(await getByCategory(s.categoryId, s.itemCount));
      return wrap(<Articles items={items} layout={s.layout} />, s.category ? `/${s.category.slug}` : undefined);
    }
    case "SPECIAL":
      return wrap(<div className="grid gap-5 md:grid-cols-3">{(await getSpecial(s.itemCount)).map((a) => <StackCard key={a.id} a={a} showSummary />)}</div>, "/ozel-haberler");
    case "VIDEOS": {
      const vids = await getVideos(s.itemCount);
      if (!vids.length) return null;
      const [first, ...rest] = vids;
      return wrap(
        <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <VideoCard v={first} dark={dark} />
          <div className="grid grid-cols-2 gap-4">{rest.slice(0, 4).map((v) => <VideoCard key={v.id} v={v} dark={dark} />)}</div>
        </div>, "/video");
    }
    case "GALLERIES": {
      const gals = await getGalleries(s.itemCount);
      if (!gals.length) return null;
      return wrap(
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {gals.map((g) => (
            <Link key={g.id} href={`/galeri/${g.slug}`} className="group relative block aspect-[4/3] overflow-hidden rounded-[var(--radius)] bg-slate-900">
              <Img src={g.coverImage} alt={g.title} className="h-full w-full opacity-90 transition group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
              <span className="absolute right-2 top-2 rounded bg-black/70 px-2 py-0.5 text-xs text-white">📷 {g._count.images}</span>
              <span className="absolute inset-x-0 bottom-0 p-3 text-sm font-bold text-white">{g.title}</span>
            </Link>
          ))}
        </div>, "/galeri");
    }
    case "COLUMNISTS": {
      const cols = await getColumnists(s.itemCount);
      if (!cols.length) return null;
      return wrap(
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {cols.map((c) => (
            <Link key={c.id} href={c.articles[0] ? `/haber/${c.articles[0].slug}` : `/yazar/${c.slug}`} className={`group rounded-[var(--radius)] border p-4 text-center ${dark ? "border-white/10" : "border-slate-200 bg-white"} hover:shadow-md`}>
              <Img src={c.avatarUrl} alt={c.name} className="mx-auto h-20 w-20 rounded-full" />
              <p className={`mt-2 text-sm font-bold ${dark ? "text-white" : ""}`}>{c.name}</p>
              {c.articles[0] && <p className={`mt-1 line-clamp-2 text-xs ${dark ? "text-white/70" : "text-slate-600"} group-hover:text-brand`}>{c.articles[0].title}</p>}
              {c.articles[0] && <p className="mt-1 text-[10px] text-slate-400">{timeAgo(c.articles[0].publishedAt)}</p>}
            </Link>
          ))}
        </div>, "/yazarlar");
    }
    case "NEWSLETTER": {
      const st = await getSettings();
      if (!st.newsletter.enabled) return null;
      return (
        <section className="py-6"><div className="mx-auto max-w-7xl px-4">
          <div className="grid items-center gap-4 rounded-[var(--radius)] bg-brand p-6 text-white md:grid-cols-2 md:p-8">
            <div><h2 className="text-2xl font-black">{st.newsletter.title}</h2><p className="mt-1 text-white/80">{st.newsletter.text}</p></div>
            <div className="rounded-lg bg-white/10 p-3"><NewsletterForm consentText={st.newsletter.consentText} dark /></div>
          </div>
        </div></section>
      );
    }
    case "SOCIAL": {
      const st = await getSettings();
      if (!Object.values(st.social).some(Boolean)) return null;
      return wrap(<div className="flex justify-center py-2"><SocialIcons social={st.social} /></div>);
    }
    case "AD":
      return <div className="mx-auto max-w-7xl px-4 py-3"><AdSlot placement={cfg.placement || "home_top"} /></div>;
    case "CUSTOM_HTML":
      return cfg.html ? wrap(<AdCode html={cfg.html} />) : null;
    default:
      return null;
  }
}

export default async function HomePage() {
  const sections = await db.homeSection.findMany({ where: { isVisible: true }, orderBy: { order: "asc" }, include: { category: { select: { slug: true } } } });
  const used = new Set<string>();
  // Sırayla oluşturulur ki aynı haber üst bölümlerde tekrar etmesin
  const rendered = [];
  for (const s of sections) rendered.push(<div key={s.id}>{await Section({ s, used })}</div>);
  return (
    <>
      <h1 className="sr-only">{(await getSettings()).general.siteName}</h1>
      {rendered}
      <ViewTracker />
    </>
  );
}
