import type { Metadata } from "next";
import Script from "next/script";
import { getSettings } from "@/lib/settings";
import { publishDue, getAd } from "@/lib/content";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { BottomNav } from "@/components/site/bottom-nav";
import { CookieBanner } from "@/components/site/cookie-banner";
import { AdView } from "@/components/site/ad-slot";
import { AdCode } from "@/components/site/ad-code";
import { JsonLd } from "@/components/site/json-ld";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  const base = s.general.siteUrl.replace(/\/$/, "");
  return {
    metadataBase: new URL(base),
    title: { default: s.seo.defaultTitle, template: s.seo.titleTemplate || `%s | ${s.general.siteName}` },
    description: s.seo.defaultDescription,
    keywords: s.seo.defaultKeywords,
    applicationName: s.general.siteName,
    alternates: { canonical: "/", types: { "application/rss+xml": `${base}/rss.xml` } },
    openGraph: { type: "website", siteName: s.general.siteName, locale: "tr_TR", images: s.seo.ogImage ? [s.seo.ogImage] : undefined },
    twitter: { card: "summary_large_image", site: s.seo.twitterHandle || undefined },
    robots: s.seo.noindex ? { index: false, follow: false } : { index: true, follow: true, "max-image-preview": "large" },
    verification: {
      google: s.integrations.gscVerification || undefined,
      yandex: s.integrations.yandexVerification || undefined,
      other: s.integrations.bingVerification ? { "msvalidate.01": s.integrations.bingVerification } : undefined,
    },
    icons: s.general.faviconUrl ? { icon: s.general.faviconUrl, apple: s.general.faviconUrl } : undefined,
    manifest: "/manifest.webmanifest",
  };
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  await publishDue();
  const s = await getSettings();
  const sticky = await getAd("mobile_sticky");
  const radius = { none: "0px", md: "0.5rem", lg: "1rem" }[s.theme.cardRadius] ?? "0.5rem";
  const ga = s.integrations.ga4MeasurementId;
  const base = s.general.siteUrl.replace(/\/$/, "");
  return (
    <div style={{ ["--color-primary" as string]: s.theme.primaryColor, ["--color-accent" as string]: s.theme.accentColor, ["--radius" as string]: radius }}
      className={s.theme.fontFamily === "serif" ? "[&_.font-site-heading]:font-serif-site" : ""}>
      <a href="#icerik" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:p-2">İçeriğe geç</a>
      <Header />
      <main id="icerik" className="min-h-[60vh] pb-16 md:pb-0">{children}</main>
      <Footer />
      <BottomNav />
      {sticky && sticky.type !== "VIDEO" && (
        <div className="fixed inset-x-0 bottom-14 z-30 bg-white/95 p-1 shadow md:hidden"><AdView ad={{ ...sticky, device: "ALL" }} /></div>
      )}
      {s.cookies.bannerEnabled && <CookieBanner text={s.cookies.bannerText} policyUrl={s.cookies.policyUrl} />}
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "NewsMediaOrganization", name: s.general.siteName, url: base,
        logo: s.general.logoUrl ? (s.general.logoUrl.startsWith("http") ? s.general.logoUrl : base + s.general.logoUrl) : undefined,
        sameAs: Object.values(s.social).filter(Boolean),
      }} />
      {ga && (
        <>
          <Script id="ga-init" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;var c=localStorage.getItem('hp_cookie_consent')==='all'?'granted':'denied';gtag('consent','default',{analytics_storage:c,ad_storage:c,ad_user_data:c,ad_personalization:c});gtag('js',new Date());gtag('config','${ga}');`}</Script>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} strategy="afterInteractive" />
        </>
      )}
      {s.integrations.adsenseClientId && (
        <Script async src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${s.integrations.adsenseClientId}`} crossOrigin="anonymous" strategy="afterInteractive" />
      )}
      {s.integrations.customHeadHtml && <AdCode html={s.integrations.customHeadHtml} />}
      {s.integrations.customBodyHtml && <AdCode html={s.integrations.customBodyHtml} />}
    </div>
  );
}
