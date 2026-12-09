import Link from "next/link";
import type { ArticleCard } from "@/lib/content";
import { getMostRead } from "@/lib/content";
import { WideCard, RowCard, OverlayCard } from "./cards";
import { AdSlot } from "./ad-slot";

export function Pager({ page, hasNext, base }: { page: number; hasNext: boolean; base: string }) {
  const sep = base.includes("?") ? "&" : "?";
  if (page <= 1 && !hasNext) return null;
  return (
    <nav className="mt-6 flex justify-between" aria-label="Sayfalama">
      {page > 1 ? <Link rel="prev" href={page === 2 ? base : `${base}${sep}sayfa=${page - 1}`} className="rounded-lg border px-4 py-2 text-sm font-semibold hover:bg-slate-50">← Önceki</Link> : <span />}
      {hasNext && <Link rel="next" href={`${base}${sep}sayfa=${page + 1}`} className="rounded-lg border px-4 py-2 text-sm font-semibold hover:bg-slate-50">Sonraki →</Link>}
    </nav>
  );
}

export async function ListLayout({ title, description, items, page, hasNext, base, categoryId, top, featureFirst = true }: {
  title: string; description?: string | null; items: ArticleCard[]; page: number; hasNext: boolean; base: string; categoryId?: string | null; top?: React.ReactNode; featureFirst?: boolean;
}) {
  const most = await getMostRead(8);
  const [first, ...rest] = items;
  const showFeature = featureFirst && page === 1 && first;
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <header className="mb-4 border-b-2 border-slate-200 pb-3">
        <h1 className="font-site-heading text-3xl font-black">{title}</h1>
        {description && <p className="mt-1 text-slate-600">{description}</p>}
        {top}
      </header>
      <AdSlot placement="category_top" categoryId={categoryId} className="mb-6" />
      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div>
          {!items.length && <p className="py-10 text-center text-slate-500">Bu bölümde henüz içerik yok.</p>}
          {showFeature && <OverlayCard a={first} big eager className="mb-4 aspect-[16/9]" />}
          {(showFeature ? rest : items).map((a) => <WideCard key={a.id} a={a} />)}
          <Pager page={page} hasNext={hasNext} base={base} />
        </div>
        <aside className="space-y-6">
          <AdSlot placement="sidebar" categoryId={categoryId} />
          <div className="rounded-[var(--radius)] border border-slate-200 p-4 lg:sticky lg:top-14">
            <p className="mb-2 text-sm font-extrabold uppercase">En çok okunanlar</p>
            {most.map((a, i) => <RowCard key={a.id} a={a} n={i + 1} />)}
          </div>
        </aside>
      </div>
    </div>
  );
}
