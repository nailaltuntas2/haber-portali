import Link from "next/link";
import { getFooterPages, getFooterCategories, getMenu } from "@/lib/content";
import { getSettings } from "@/lib/settings";
import { SocialIcons } from "./social";

/* eslint-disable @next/next/no-img-element */
export async function Footer() {
  const [s, pages, cats, footerMenu] = await Promise.all([getSettings(), getFooterPages(), getFooterCategories(), getMenu("FOOTER")]);
  return (
    <footer className="mt-12 bg-slate-950 pb-20 text-slate-300 md:pb-0">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:grid-cols-4">
        <div className="md:col-span-1">
          {s.general.logoDarkUrl || s.general.logoUrl ? <img src={s.general.logoDarkUrl || s.general.logoUrl} alt={s.general.siteName} className="h-10 w-auto" /> : <p className="text-2xl font-black text-white">{s.general.siteName}</p>}
          <p className="mt-2 text-sm text-slate-400">{s.general.slogan}</p>
          <div className="mt-4"><SocialIcons social={s.social} dark /></div>
        </div>
        <div className="md:col-span-2">
          <p className="mb-3 text-sm font-bold uppercase text-white">Kategoriler</p>
          <ul className="grid grid-cols-2 gap-1.5 text-sm sm:grid-cols-3">
            {cats.map((c) => <li key={c.slug}><Link href={`/${c.slug}`} className="hover:text-white">{c.name}</Link></li>)}
            {footerMenu.map((m) => <li key={m.id}><Link href={m.href} className="hover:text-white">{m.label}</Link></li>)}
          </ul>
        </div>
        <div>
          <p className="mb-3 text-sm font-bold uppercase text-white">Kurumsal</p>
          <ul className="space-y-1.5 text-sm">
            {pages.map((p) => <li key={p.slug}><Link href={`/sayfa/${p.slug}`} className="hover:text-white">{p.title}</Link></li>)}
            <li><Link href="/video/paylas" className="hover:text-white">Video gönder</Link></li>
            <li><a href="/rss.xml" className="hover:text-white">RSS</a></li>
          </ul>
          {(s.general.contactEmail || s.general.contactPhone) && (
            <p className="mt-4 text-xs text-slate-400">{s.general.contactEmail}<br />{s.general.contactPhone}</p>
          )}
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} {s.general.siteName}. {s.general.footerText}
      </div>
    </footer>
  );
}
