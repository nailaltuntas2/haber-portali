import Link from "next/link";
import { db } from "@/lib/db";
import { cardSelect } from "@/lib/content";
import { Pager } from "@/components/site/list-page";
import { AdSlot } from "@/components/site/ad-slot";
import { formatDate } from "@/lib/format";
import { Img } from "@/components/site/cards";

export const metadata = { title: "Son Dakika Haberleri", description: "Türkiye ve dünyadan son dakika gelişmeleri, anbean.", alternates: { canonical: "/son-dakika" } };
const PER = 40;

export default async function BreakingPage({ searchParams }: { searchParams: Promise<{ sayfa?: string }> }) {
  const page = Math.max(1, Number((await searchParams).sayfa) || 1);
  const items = await db.article.findMany({ where: { status: "PUBLISHED", publishedAt: { lte: new Date() }, type: { not: "COLUMN" } }, orderBy: { publishedAt: "desc" }, skip: (page - 1) * PER, take: PER + 1, select: cardSelect });
  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <h1 className="mb-1 font-site-heading text-3xl font-black">Son Dakika</h1>
      <p className="mb-6 text-slate-600">En yeni haberler, yayın sırasıyla.</p>
      <AdSlot placement="category_top" className="mb-6" />
      <ol className="relative border-l-2 border-slate-200">
        {items.slice(0, PER).map((a) => (
          <li key={a.id} className="mb-5 ml-5">
            <span className={`absolute -left-[7px] mt-1.5 h-3 w-3 rounded-full ${a.isBreaking ? "bg-brand-accent" : "bg-slate-300"}`} />
            <Link href={`/haber/${a.slug}`} className="group flex gap-4">
              <div className="flex-1">
                <time className="text-xs font-bold text-brand-accent">{formatDate(a.publishedAt)}</time>
                <h2 className="font-semibold leading-snug group-hover:text-brand">{a.isBreaking && <span className="mr-1 rounded bg-brand-accent px-1 text-[10px] font-bold text-white">SON DAKİKA</span>}{a.title}</h2>
                {a.category && <span className="text-xs text-slate-400">{a.category.name}</span>}
              </div>
              {a.coverImage && <Img src={a.coverImage} alt={a.coverAlt || a.title} className="hidden h-16 w-28 shrink-0 rounded sm:block" />}
            </Link>
          </li>
        ))}
      </ol>
      <Pager page={page} hasNext={items.length > PER} base="/son-dakika" />
    </div>
  );
}
