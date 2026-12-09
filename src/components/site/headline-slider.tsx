"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

/* eslint-disable @next/next/no-img-element */
type Item = { id: string; slug: string; title: string; image: string | null; category: string | null; alt: string };

export function HeadlineSlider({ items }: { items: Item[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || items.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % items.length), 5000);
    return () => clearInterval(t);
  }, [paused, items.length]);
  if (!items.length) return null;
  const cur = items[i];
  return (
    <div className="overflow-hidden rounded-[var(--radius)] bg-slate-900" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <Link href={`/haber/${cur.slug}`} className="group relative block aspect-[16/9] md:aspect-[16/8]">
        {items.map((it, k) => (
          <img key={it.id} src={it.image || ""} alt={it.alt} loading={k === 0 ? "eager" : "lazy"} fetchPriority={k === 0 ? "high" : "auto"}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${k === i ? "opacity-100" : "opacity-0"}`} />
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-4 md:p-6">
          {cur.category && <span className="mb-2 inline-block rounded bg-brand-accent px-2 py-0.5 text-xs font-bold uppercase text-white">{cur.category}</span>}
          <h2 className="font-site-heading text-xl font-black leading-tight text-white md:text-4xl">{cur.title}</h2>
        </div>
      </Link>
      <div className="no-scrollbar flex overflow-x-auto bg-slate-950" role="tablist" aria-label="Manşet haberleri">
        {items.map((it, k) => (
          <button key={it.id} role="tab" aria-selected={k === i} aria-label={it.title} onMouseEnter={() => setI(k)} onFocus={() => setI(k)} onClick={() => setI(k)}
            className={`min-w-10 flex-1 border-t-4 py-2 text-sm font-bold ${k === i ? "border-brand-accent bg-white/10 text-white" : "border-transparent text-white/60 hover:text-white"}`}>
            {k + 1}
          </button>
        ))}
      </div>
    </div>
  );
}
