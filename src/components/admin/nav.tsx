"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

type Nav = { group: string; items: { href: string; label: string }[] }[];

export function AdminNav({ nav, siteName }: { nav: Nav; siteName: string }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const all = nav.flatMap((g) => g.items.map((i) => i.href));
  // en uzun eşleşen bağlantı etkin sayılır
  const active = all.filter((h) => path === h || (h !== "/admin" && path.startsWith(h + "/"))).sort((a, b) => b.length - a.length)[0];
  return (
    <>
      <div className="flex items-center justify-between bg-slate-900 px-4 py-3 text-white lg:hidden">
        <span className="font-bold">{siteName} · Yönetim</span>
        <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menü" className="rounded border border-white/30 px-2 py-1 text-sm">☰</button>
      </div>
      <aside className={`${open ? "block" : "hidden"} w-full shrink-0 bg-slate-900 text-slate-300 lg:sticky lg:top-0 lg:block lg:h-screen lg:w-64 lg:overflow-y-auto`}>
        <div className="hidden px-5 py-5 lg:block">
          <Link href="/admin" className="text-lg font-bold text-white">{siteName}</Link>
          <p className="text-xs text-slate-400">Yönetim Paneli</p>
        </div>
        <nav className="space-y-5 px-3 pb-6">
          {nav.map((g) => (
            <div key={g.group}>
              <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">{g.group}</p>
              {g.items.map((i) => (
                <Link key={i.href} href={i.href} onClick={() => setOpen(false)}
                  className={`block rounded-lg px-3 py-2 text-sm ${active === i.href ? "bg-blue-700 text-white" : "hover:bg-slate-800 hover:text-white"}`}>
                  {i.label}
                </Link>
              ))}
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
