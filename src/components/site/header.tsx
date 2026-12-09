import Link from "next/link";
import { getMenu, getBreaking } from "@/lib/content";
import { getSettings } from "@/lib/settings";
import { MobileMenu } from "./mobile-menu";
import { AdSlot } from "./ad-slot";
import { SocialIcons } from "./social";
import { formatDate } from "@/lib/format";

/* eslint-disable @next/next/no-img-element */
export async function Header() {
  const [s, menu] = await Promise.all([getSettings(), getMenu("HEADER")]);
  const breaking = s.breaking.tickerEnabled ? await getBreaking(s.breaking.tickerCount, s.breaking.tickerHours) : [];
  const dark = s.theme.headerStyle !== "light";
  const headerBg = s.theme.headerStyle === "dark" ? "bg-slate-950 text-white" : s.theme.headerStyle === "primary" ? "bg-brand text-white" : "bg-white text-slate-900";
  const logo = dark ? s.general.logoDarkUrl || s.general.logoUrl : s.general.logoUrl;

  return (
    <header className="relative z-30">
      <div className="hidden border-b border-slate-200 bg-slate-50 text-xs text-slate-600 md:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-1.5">
          <span>{formatDate(new Date(), false)}{s.general.showWeatherCity && ` · ${s.general.showWeatherCity}`}</span>
          <div className="flex items-center gap-4">
            <Link href="/sayfa/kunye" className="hover:text-slate-900">Künye</Link>
            <Link href="/sayfa/iletisim" className="hover:text-slate-900">İletişim</Link>
            <SocialIcons social={s.social} size="sm" />
          </div>
        </div>
      </div>
      <div className={headerBg}>
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
          <MobileMenu menu={menu} siteName={s.general.siteName} />
          <Link href="/" className="flex shrink-0 items-center gap-2" aria-label={`${s.general.siteName} ana sayfa`}>
            {logo ? <img src={logo} alt={s.general.siteName} className="h-10 w-auto md:h-14" /> : (
              <span className="flex items-baseline gap-1">
                <span className="font-site-heading text-2xl font-black tracking-tight md:text-3xl">{s.general.siteName}</span>
              </span>
            )}
          </Link>
          {s.general.slogan && <span className={`hidden text-sm lg:block ${dark ? "text-white/70" : "text-slate-500"}`}>{s.general.slogan}</span>}
          <div className="ml-auto hidden md:block"><AdSlot placement="header" className="max-w-[728px]" /></div>
          <form action="/arama" className="ml-auto hidden lg:block" role="search">
            <input name="q" placeholder="Haber, video ara…" aria-label="Sitede ara"
              className={`w-56 rounded-full border px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-brand ${dark ? "border-white/30 bg-white/10 text-white placeholder:text-white/60" : "border-slate-300 bg-white"}`} />
          </form>
          <Link href="/arama" className="ml-auto lg:hidden" aria-label="Ara">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          </Link>
        </div>
      </div>
      <nav className="sticky top-0 hidden border-y border-slate-200 bg-white shadow-sm [overflow-x:clip] lg:block" aria-label="Ana menü">
        <ul className="mx-auto flex max-w-7xl flex-wrap items-center px-2">
          {menu.map((m, idx) => (
            <li key={m.id} className="group relative">
              <Link href={m.href} target={m.newTab ? "_blank" : undefined}
                className={`block px-2.5 py-2.5 text-[13px] font-bold uppercase tracking-tight transition hover:text-brand ${m.highlight ? "text-brand-accent" : "text-slate-800"}`}>
                {m.label}{m.children.length > 0 && <span className="ml-0.5 text-[9px]">▾</span>}
              </Link>
              {m.children.length > 0 && (
                <ul className={`invisible absolute top-full min-w-48 ${idx > menu.length / 2 ? "right-0" : "left-0"} rounded-b-lg border border-slate-200 bg-white py-1 opacity-0 shadow-lg transition group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100`}>
                  {m.children.map((c) => <li key={c.id}><Link href={c.href} className="block px-4 py-2 text-sm hover:bg-slate-50 hover:text-brand">{c.label}</Link></li>)}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </nav>
      {breaking.length > 0 && (
        <div className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-7xl items-stretch overflow-hidden px-0 md:px-4">
            <Link href="/son-dakika" className="z-10 flex shrink-0 items-center bg-brand-accent px-3 py-2 text-xs font-black uppercase tracking-wide text-white">
              <span className="mr-1.5 inline-block h-2 w-2 animate-pulse rounded-full bg-white" />{s.breaking.tickerLabel}
            </Link>
            <div className="relative flex-1 overflow-hidden">
              <div className="animate-ticker flex w-max whitespace-nowrap py-2" style={{ ["--ticker-duration" as string]: `${Math.max(30, breaking.length * 9)}s` }}>
                {[...breaking, ...breaking].map((b, i) => (
                  <Link key={i} href={`/haber/${b.slug}`} className="mx-5 text-sm font-medium text-slate-800 hover:text-brand">
                    <span className="mr-2 text-xs font-bold text-brand-accent">{new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit" }).format(b.publishedAt!)}</span>{b.title}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
