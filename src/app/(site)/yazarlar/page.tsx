import Link from "next/link";
import { getColumnists } from "@/lib/content";
import { Img } from "@/components/site/cards";
import { timeAgo } from "@/lib/format";

export const metadata = { title: "Köşe Yazarları", alternates: { canonical: "/yazarlar" } };
export default async function ColumnistsPage() {
  const cols = await getColumnists(100);
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <h1 className="mb-6 font-site-heading text-3xl font-black">Köşe Yazarları</h1>
      {!cols.length && <p className="text-slate-500">Henüz köşe yazarı yok.</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cols.map((c) => (
          <div key={c.id} className="flex gap-4 rounded-[var(--radius)] border border-slate-200 p-4">
            <Link href={`/yazar/${c.slug}`}><Img src={c.avatarUrl} alt={c.name} className="h-20 w-20 shrink-0 rounded-full" /></Link>
            <div className="min-w-0">
              <Link href={`/yazar/${c.slug}`} className="font-bold hover:text-brand">{c.name}</Link>
              {c.title && <p className="text-xs text-slate-500">{c.title}</p>}
              {c.articles[0] && (
                <Link href={`/haber/${c.articles[0].slug}`} className="mt-2 block">
                  <span className="line-clamp-2 text-sm font-semibold text-slate-800 hover:text-brand">{c.articles[0].title}</span>
                  <span className="text-xs text-slate-400">{timeAgo(c.articles[0].publishedAt)}</span>
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
