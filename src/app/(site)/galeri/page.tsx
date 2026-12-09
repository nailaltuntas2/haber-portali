import Link from "next/link";
import { db } from "@/lib/db";
import { Img } from "@/components/site/cards";
import { Pager } from "@/components/site/list-page";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Foto Galeri", alternates: { canonical: "/galeri" } };
const PER = 24;
export default async function GalleriesPage({ searchParams }: { searchParams: Promise<{ sayfa?: string }> }) {
  const page = Math.max(1, Number((await searchParams).sayfa) || 1);
  const items = await db.gallery.findMany({ where: { isPublished: true }, orderBy: { publishedAt: "desc" }, skip: (page - 1) * PER, take: PER + 1, include: { _count: { select: { images: true } } } });
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <h1 className="mb-6 font-site-heading text-3xl font-black">Foto Galeri</h1>
      {!items.length && <p className="text-slate-500">Henüz galeri yok.</p>}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {items.slice(0, PER).map((g) => (
          <Link key={g.id} href={`/galeri/${g.slug}`} className="group block">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius)]">
              <Img src={g.coverImage} alt={g.title} className="h-full w-full transition group-hover:scale-105" />
              <span className="absolute right-2 top-2 rounded bg-black/70 px-2 py-0.5 text-xs text-white">📷 {g._count.images}</span>
            </div>
            <h2 className="mt-2 line-clamp-2 font-bold group-hover:text-brand">{g.title}</h2>
            <p className="text-xs text-slate-400">{formatDate(g.publishedAt, false)}</p>
          </Link>
        ))}
      </div>
      <Pager page={page} hasNext={items.length > PER} base="/galeri" />
    </div>
  );
}
