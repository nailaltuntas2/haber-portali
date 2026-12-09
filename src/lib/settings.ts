import { cache } from "react";
import { db } from "./db";

// Tüm site ayarları yönetim panelinden düzenlenir. Burada yalnızca varsayılanlar var.
export const SETTING_DEFAULTS = {
  general: {
    siteName: "Haber Portalı",
    slogan: "Güncel, güvenilir, hızlı haber",
    logoUrl: "",
    logoDarkUrl: "",
    faviconUrl: "",
    siteUrl: process.env.SITE_URL || "http://localhost:3000",
    contactEmail: "",
    contactPhone: "",
    address: "",
    footerText: "Tüm hakları saklıdır.",
    showWeatherCity: "Zonguldak",
  },
  theme: {
    primaryColor: "#0f3d7a",
    accentColor: "#e4572e",
    headerStyle: "light", // light | dark | primary
    fontFamily: "system", // system | serif
    cardRadius: "md", // none | md | lg
  },
  seo: {
    defaultTitle: "Haber Portalı - Son dakika ve güncel haberler",
    titleTemplate: "%s | Haber Portalı",
    defaultDescription: "Türkiye ve dünyadan son dakika haberleri, ekonomi, spor, teknoloji ve yerel haberler.",
    defaultKeywords: "haber, son dakika, gündem, ekonomi, spor",
    ogImage: "",
    twitterHandle: "",
    newsPublicationName: "Haber Portalı",
    newsLanguage: "tr",
    robotsExtra: "",
    noindex: false,
  },
  integrations: {
    ga4MeasurementId: "",
    gscVerification: "",
    bingVerification: "",
    yandexVerification: "",
    adsenseClientId: "",
    adManagerNetworkCode: "",
    customHeadHtml: "",
    customBodyHtml: "",
  },
  social: {
    facebook: "",
    x: "",
    instagram: "",
    youtube: "",
    linkedin: "",
    tiktok: "",
    telegram: "",
    whatsappChannel: "",
  },
  headline: {
    mode: "manual", // manual | auto
    count: 10,
    autoOnlyWithImage: true,
  },
  breaking: {
    tickerEnabled: true,
    tickerLabel: "SON DAKİKA",
    tickerCount: 10,
    tickerHours: 24,
  },
  comments: {
    enabled: true,
    requireApproval: true,
    bannedWords: "",
    maxLinks: 1,
    minLength: 3,
    maxLength: 1500,
  },
  newsletter: {
    enabled: true,
    title: "Haber bültenine abone olun",
    text: "Günün öne çıkan haberleri her sabah e-posta kutunuzda.",
    consentText: "KVKK aydınlatma metnini okudum, e-posta adresimin bülten gönderimi için işlenmesini kabul ediyorum.",
  },
  cookies: {
    bannerEnabled: true,
    bannerText: "Sitemizde deneyiminizi iyileştirmek için çerezler kullanıyoruz. Ayrıntılar için çerez politikamızı inceleyebilirsiniz.",
    policyUrl: "/sayfa/cerez-politikasi",
  },
} as const;

type Widen<T> = T extends string ? string : T extends number ? number : T extends boolean ? boolean : { -readonly [K in keyof T]: Widen<T[K]> };
export type Settings = { -readonly [K in keyof typeof SETTING_DEFAULTS]: Widen<(typeof SETTING_DEFAULTS)[K]> };
export type SettingGroup = keyof Settings;

export const getSettings = cache(async (): Promise<Settings> => {
  const rows = await db.setting.findMany();
  const out = structuredClone(SETTING_DEFAULTS) as unknown as Settings;
  for (const row of rows) {
    const key = row.key as SettingGroup;
    if (key in out && row.value && typeof row.value === "object") {
      Object.assign(out[key] as object, row.value as object);
    }
  }
  return out;
});

/** Formdan gelen değerleri varsayılanlardaki tiplere göre dönüştürür; bilinmeyen alanları yok sayar. */
export function coerceGroup(group: SettingGroup, fd: FormData): Record<string, unknown> {
  const defaults = SETTING_DEFAULTS[group] as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [k, def] of Object.entries(defaults)) {
    if (typeof def === "boolean") out[k] = fd.get(k) === "on" || fd.get(k) === "true";
    else if (typeof def === "number") {
      const n = Number(fd.get(k));
      out[k] = Number.isFinite(n) ? n : def;
    } else {
      const v = fd.get(k);
      out[k] = typeof v === "string" ? v.trim().slice(0, 20000) : def;
    }
  }
  return out;
}
