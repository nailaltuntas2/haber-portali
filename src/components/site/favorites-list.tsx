"use client";
/* eslint-disable react-hooks/set-state-in-effect -- localStorage / yol değişimi yalnızca istemcide, bağlandıktan sonra okunur */
import Link from "next/link";
import { useEffect, useState } from "react";
import { readFavorites } from "./favorite";

/* eslint-disable @next/next/no-img-element */
type Item = { id: string; slug: string; title: string; coverImage: string | null; publishedAt: string };
export function FavoritesList() {
  const [items, setItems] = useState<Item[] | null>(null);
  useEffect(() => {
    const ids = readFavorites();
    if (!ids.length) { setItems([]); return; }
    fetch(`/api/haberler?ids=${ids.slice(0, 100).join(",")}`).then((r) => r.json()).then((d) => setItems(d.items)).catch(() => setItems([]));
  }, []);
  if (items === null) return <p className="text-slate-500">Yükleniyor…</p>;
  if (!items.length) return <p className="text-slate-500">Henüz favori haberiniz yok. Haber sayfalarındaki ☆ düğmesiyle ekleyebilirsiniz.</p>;
  return (
    <ul className="divide-y">
      {items.map((a) => (
        <li key={a.id}><Link href={`/haber/${a.slug}`} className="flex gap-3 py-3 hover:text-brand">
          {a.coverImage && <img src={a.coverImage} alt="" className="h-16 w-24 rounded object-cover" />}
          <span className="font-semibold">{a.title}</span>
        </Link></li>
      ))}
    </ul>
  );
}
