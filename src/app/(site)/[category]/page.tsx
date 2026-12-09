import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { db } from "@/lib/db";
import { getByCategory } from "@/lib/content";
import { ListLayout } from "@/components/site/list-page";
import { JsonLd } from "@/components/site/json-ld";
import { getSettings } from "@/lib/settings";

const PER = 20;
const load = cache((slug: string) => db.category.findFirst({
  where: { slug: decodeURIComponent(slug), isActive: true },
  include: { children: { where: { isActive: true }, orderBy: { order: "asc" } }, parent: true },
}));

export async function generateMetadata({ params, searchParams }: { params: Promise<{ category: string }>; searchParams: Promise<{ sayfa?: string }> }): Promise<Metadata> {
  const c = await load((await params).category);
  if (!c) return { title: "Sayfa bulunamadı" };
  const page = Number((await searchParams).sayfa) || 1;
  return {
    title: (c.seoTitle || `${c.name} Haberleri`) + (page > 1 ? ` - Sayfa ${page}` : ""),
    description: c.seoDescription || c.description || `${c.name} kategorisindeki en son haberler.`,
    alternates: { canonical: page > 1 ? `/${c.slug}?sayfa=${page}` : `/${c.slug}` },
    openGraph: c.imageUrl ? { images: [c.imageUrl] } : undefined,
  };
}

export default async function CategoryPage({ params, searchParams }: { params: Promise<{ category: string }>; searchParams: Promise<{ sayfa?: string }> }) {
  const c = await load((await params).category);
  if (!c) notFound();
  const page = Math.max(1, Number((await searchParams).sayfa) || 1);
  const items = await getByCategory(c.id, PER + 1, (page - 1) * PER);
  const base = (await getSettings()).general.siteUrl.replace(/\/$/, "");
  return (
    <>
      <ListLayout title={c.name} description={c.description} items={items.slice(0, PER)} page={page} hasNext={items.length > PER} base={`/${c.slug}`} categoryId={c.id}
        top={(c.children.length > 0 || c.parent) && (
          <div className="mt-3 flex flex-wrap gap-2">
            {c.parent && <Link href={`/${c.parent.slug}`} className="rounded-full border px-3 py-1 text-xs font-semibold">← {c.parent.name}</Link>}
            {c.children.map((ch) => <Link key={ch.id} href={`/${ch.slug}`} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold hover:bg-slate-200">{ch.name}</Link>)}
          </div>
        )} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Ana Sayfa", item: base },
        ...(c.parent ? [{ "@type": "ListItem", position: 2, name: c.parent.name, item: `${base}/${c.parent.slug}` }] : []),
        { "@type": "ListItem", position: c.parent ? 3 : 2, name: c.name, item: `${base}/${c.slug}` },
      ] }} />
    </>
  );
}
