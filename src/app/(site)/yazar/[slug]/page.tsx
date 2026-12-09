import { notFound } from "next/navigation";
import { cache } from "react";
import { db } from "@/lib/db";
import { cardSelect } from "@/lib/content";
import { getSettings } from "@/lib/settings";
import { WideCard, Img } from "@/components/site/cards";
import { Pager } from "@/components/site/list-page";
import { JsonLd } from "@/components/site/json-ld";

const PER = 20;
const load = cache((slug: string) => db.user.findUnique({ where: { slug: decodeURIComponent(slug) }, select: { id: true, name: true, slug: true, avatarUrl: true, title: true, bio: true, socials: true, isActive: true, showAsColumnist: true } }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const u = await load((await params).slug);
  return u ? { title: `${u.name} - Yazıları`, description: u.bio ?? undefined, alternates: { canonical: `/yazar/${u.slug}` } } : { title: "Bulunamadı" };
}

export default async function AuthorPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ sayfa?: string }> }) {
  const u = await load((await params).slug);
  if (!u) notFound();
  const page = Math.max(1, Number((await searchParams).sayfa) || 1);
  const items = await db.article.findMany({ where: { authorId: u.id, status: "PUBLISHED", publishedAt: { lte: new Date() } }, orderBy: { publishedAt: "desc" }, skip: (page - 1) * PER, take: PER + 1, select: cardSelect });
  if (!items.length && !u.showAsColumnist) notFound();
  const socials = Object.entries((u.socials ?? {}) as Record<string, string>).filter(([, v]) => v && /^https?:\/\//.test(v));
  const base = (await getSettings()).general.siteUrl.replace(/\/$/, "");
  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <header className="mb-6 flex flex-col items-center gap-4 rounded-[var(--radius)] bg-slate-50 p-6 text-center sm:flex-row sm:text-left">
        <Img src={u.avatarUrl} alt={u.name} className="h-28 w-28 shrink-0 rounded-full" eager />
        <div>
          <h1 className="font-site-heading text-3xl font-black">{u.name}</h1>
          {u.title && <p className="font-semibold text-brand">{u.title}</p>}
          {u.bio && <p className="mt-2 text-slate-600">{u.bio}</p>}
          {socials.length > 0 && (
            <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
              {socials.map(([k, v]) => <a key={k} href={v} target="_blank" rel="noopener noreferrer me" className="rounded-full border px-3 py-1 text-xs font-semibold capitalize hover:bg-white">{k}</a>)}
            </div>
          )}
        </div>
      </header>
      <h2 className="mb-2 text-lg font-extrabold uppercase">Yazıları</h2>
      {items.slice(0, PER).map((a) => <WideCard key={a.id} a={a} />)}
      <Pager page={page} hasNext={items.length > PER} base={`/yazar/${u.slug}`} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "ProfilePage", mainEntity: { "@type": "Person", name: u.name, jobTitle: u.title ?? undefined, description: u.bio ?? undefined, image: u.avatarUrl ? (u.avatarUrl.startsWith("http") ? u.avatarUrl : base + u.avatarUrl) : undefined, sameAs: socials.map(([, v]) => v), url: `${base}/yazar/${u.slug}` } }} />
    </div>
  );
}
