import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { Img } from "@/components/site/cards";
import { ShareButtons } from "@/components/site/share";
import { ViewTracker } from "@/components/site/tracker";
import { AdSlot } from "@/components/site/ad-slot";
import { JsonLd } from "@/components/site/json-ld";
import { formatDate } from "@/lib/format";

const load = cache((slug: string) => db.gallery.findFirst({ where: { slug: decodeURIComponent(slug), isPublished: true }, include: { images: { orderBy: { order: "asc" } }, article: { select: { slug: true, title: true } } } }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const g = await load((await params).slug);
  return g ? { title: `${g.title} - Foto Galeri`, description: g.description ?? undefined, alternates: { canonical: `/galeri/${g.slug}` }, openGraph: { images: g.coverImage ? [g.coverImage] : undefined } } : { title: "Bulunamadı" };
}

export default async function GalleryPage({ params }: { params: Promise<{ slug: string }> }) {
  const g = await load((await params).slug);
  if (!g) notFound();
  const base = (await getSettings()).general.siteUrl.replace(/\/$/, "");
  const others = await db.gallery.findMany({ where: { isPublished: true, id: { not: g.id } }, orderBy: { publishedAt: "desc" }, take: 4, select: { slug: true, title: true, coverImage: true } });
  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <p className="text-xs font-bold uppercase text-brand-accent">Foto Galeri</p>
      <h1 className="font-site-heading text-3xl font-black">{g.title}</h1>
      {g.description && <p className="mt-2 text-lg text-slate-700">{g.description}</p>}
      <p className="mt-2 text-sm text-slate-500">{formatDate(g.publishedAt)} · {g.images.length} fotoğraf</p>
      <div className="my-4"><ShareButtons url={`${base}/galeri/${g.slug}`} title={g.title} /></div>
      {g.article && <Link href={`/haber/${g.article.slug}`} className="mb-4 block rounded-lg bg-slate-50 p-3 text-sm font-semibold hover:text-brand">İlgili haber: {g.article.title}</Link>}
      <ol className="space-y-8">
        {g.images.map((im, i) => (
          <li key={im.id} id={`foto-${i + 1}`}>
            <figure>
              <Img src={im.url} alt={im.alt || im.caption || `${g.title} ${i + 1}`} eager={i === 0} className="w-full rounded-[var(--radius)]" />
              <figcaption className="mt-2 flex gap-3 text-sm text-slate-700"><b className="text-brand-accent">{i + 1}/{g.images.length}</b>{im.caption}</figcaption>
            </figure>
            {i === 1 && <AdSlot placement="article_inline" className="mt-6" />}
          </li>
        ))}
      </ol>
      {others.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-lg font-extrabold uppercase">Diğer galeriler</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {others.map((o) => <Link key={o.slug} href={`/galeri/${o.slug}`} className="group"><Img src={o.coverImage} alt={o.title} className="aspect-[4/3] w-full rounded-[var(--radius)]" /><p className="mt-1 line-clamp-2 text-sm font-semibold group-hover:text-brand">{o.title}</p></Link>)}
          </div>
        </section>
      )}
      <JsonLd data={{ "@context": "https://schema.org", "@type": "ImageGallery", name: g.title, description: g.description ?? undefined, image: g.images.map((i) => (i.url.startsWith("http") ? i.url : base + i.url)) }} />
      <ViewTracker type="gallery" id={g.id} />
    </div>
  );
}
