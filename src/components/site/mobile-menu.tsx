"use client";
/* eslint-disable react-hooks/set-state-in-effect -- localStorage / yol değişimi yalnızca istemcide, bağlandıktan sonra okunur */
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import type { MenuEntry } from "@/lib/content";

export function MobileMenu({ menu, siteName }: { menu: MenuEntry[]; siteName: string }) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; }, [open]);
  return (
    <div className="lg:hidden">
      <button onClick={() => setOpen(true)} aria-label="Menüyü aç" aria-expanded={open} className="flex h-10 w-10 items-center justify-center">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M3 12h18M3 18h18" /></svg>
      </button>
      {open && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <nav className="absolute inset-y-0 left-0 w-[85%] max-w-sm overflow-y-auto bg-white text-slate-900 shadow-xl" aria-label="Mobil menü">
            <div className="flex items-center justify-between border-b px-4 py-3">
              <span className="font-bold">{siteName}</span>
              <button onClick={() => setOpen(false)} aria-label="Menüyü kapat" className="text-2xl leading-none">×</button>
            </div>
            <form action="/arama" className="border-b p-3"><input name="q" placeholder="Ara…" aria-label="Ara" className="w-full rounded-full border px-4 py-2 text-sm" /></form>
            <ul className="py-2">
              {menu.map((m) => (
                <li key={m.id} className="border-b border-slate-100">
                  <div className="flex items-center">
                    <Link href={m.href} className={`flex-1 px-4 py-3 font-semibold ${m.highlight ? "text-brand-accent" : ""}`}>{m.label}</Link>
                    {m.children.length > 0 && (
                      <button onClick={() => setExpanded(expanded === m.id ? null : m.id)} aria-label="Alt menü" className="px-4 py-3">{expanded === m.id ? "−" : "+"}</button>
                    )}
                  </div>
                  {expanded === m.id && (
                    <ul className="bg-slate-50 pb-2">{m.children.map((c) => <li key={c.id}><Link href={c.href} className="block px-8 py-2 text-sm">{c.label}</Link></li>)}</ul>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        </div>
      )}
    </div>
  );
}
