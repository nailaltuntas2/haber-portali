import Link from "next/link";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { getSettings, SETTING_DEFAULTS, type SettingGroup } from "@/lib/settings";
import { PageHeader, Card, Field, Input, Textarea, Select, Checkbox } from "@/components/admin/ui";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { ImageField } from "@/components/admin/media-fields";
import { saveSettingsAction } from "../../_actions/structure";
import { removeAllSampleDataAction } from "../../_actions/articles";

export const metadata = { title: "Site ayarları" };

type FieldDef = { label: string; hint?: string; kind?: "text" | "textarea" | "image" | "color" | "select" | "code"; options?: Record<string, string> };
const GROUPS: { key: SettingGroup | "sample"; label: string; desc: string; fields?: Record<string, FieldDef> }[] = [
  { key: "general", label: "Site kimliği", desc: "Logo, site adı ve iletişim bilgileri", fields: {
    siteName: { label: "Site adı" }, slogan: { label: "Slogan" },
    logoUrl: { label: "Logo", kind: "image", hint: "Önerilen: şeffaf PNG/SVG, yükseklik 60-80 px" }, logoDarkUrl: { label: "Koyu zemin logosu", kind: "image" },
    faviconUrl: { label: "Favicon / uygulama simgesi", kind: "image", hint: "Kare, en az 512×512" },
    siteUrl: { label: "Site adresi", hint: "https://www.alanadiniz.com (sitemap ve canonical için)" },
    contactEmail: { label: "İletişim e-postası" }, contactPhone: { label: "Telefon" }, address: { label: "Adres", kind: "textarea" },
    footerText: { label: "Alt bilgi metni" }, showWeatherCity: { label: "Üst barda gösterilecek şehir" },
  } },
  { key: "theme", label: "Tasarım", desc: "Renkler ve görünüm", fields: {
    primaryColor: { label: "Ana renk", kind: "color" }, accentColor: { label: "Vurgu rengi", kind: "color" },
    headerStyle: { label: "Üst bölüm stili", kind: "select", options: { light: "Açık", dark: "Koyu", primary: "Ana renk" } },
    fontFamily: { label: "Başlık yazı tipi", kind: "select", options: { system: "Sistem (sans-serif)", serif: "Tırnaklı (serif)" } },
    cardRadius: { label: "Kart köşeleri", kind: "select", options: { none: "Keskin", md: "Hafif yuvarlak", lg: "Yuvarlak" } },
  } },
  { key: "seo", label: "SEO", desc: "Varsayılan başlık, açıklama ve Google News ayarları", fields: {
    defaultTitle: { label: "Ana sayfa başlığı" }, titleTemplate: { label: "Başlık şablonu", hint: "%s yerine sayfa başlığı gelir" },
    defaultDescription: { label: "Varsayılan açıklama", kind: "textarea" }, defaultKeywords: { label: "Anahtar kelimeler" },
    ogImage: { label: "Varsayılan paylaşım görseli", kind: "image" }, twitterHandle: { label: "X (Twitter) kullanıcı adı", hint: "@ile" },
    newsPublicationName: { label: "Google News yayın adı" }, newsLanguage: { label: "Yayın dili", hint: "tr" },
    robotsExtra: { label: "robots.txt ek satırlar", kind: "code" },
  } },
  { key: "integrations", label: "Google ve entegrasyonlar", desc: "Search Console, Analytics 4, AdSense, Ad Manager", fields: {
    ga4MeasurementId: { label: "Google Analytics 4 ölçüm kimliği", hint: "G-XXXXXXXXXX" },
    gscVerification: { label: "Google Search Console doğrulama kodu", hint: "HTML etiketi yöntemindeki content değeri" },
    bingVerification: { label: "Bing Webmaster doğrulama kodu" }, yandexVerification: { label: "Yandex doğrulama kodu" },
    adsenseClientId: { label: "Google AdSense yayıncı kimliği", hint: "ca-pub-XXXXXXXXXXXXXXXX" },
    adManagerNetworkCode: { label: "Google Ad Manager ağ kodu" },
    customHeadHtml: { label: "Özel <head> kodu", kind: "code", hint: "Yalnızca güvendiğiniz kodları ekleyin" },
    customBodyHtml: { label: "Özel <body> sonu kodu", kind: "code" },
  } },
  { key: "social", label: "Sosyal medya", desc: "Hesap bağlantıları", fields: {
    facebook: { label: "Facebook" }, x: { label: "X (Twitter)" }, instagram: { label: "Instagram" }, youtube: { label: "YouTube" },
    linkedin: { label: "LinkedIn" }, tiktok: { label: "TikTok" }, telegram: { label: "Telegram" }, whatsappChannel: { label: "WhatsApp kanalı" },
  } },
  { key: "headline", label: "Manşet", desc: "Manşetin otomatik ya da elle seçilmesi", fields: {
    mode: { label: "Manşet seçimi", kind: "select", options: { manual: "Elle (Manşet Yönetimi ekranından)", auto: "Otomatik (son haberler)" } },
    count: { label: "Manşet haber sayısı" }, autoOnlyWithImage: { label: "Otomatik modda yalnızca görselli haberler" },
  } },
  { key: "breaking", label: "Son dakika bandı", desc: "Kayan haber bandı", fields: {
    tickerEnabled: { label: "Son dakika bandını göster" }, tickerLabel: { label: "Bant etiketi" }, tickerCount: { label: "Haber sayısı" }, tickerHours: { label: "Son kaç saatin haberleri" },
  } },
  { key: "comments", label: "Yorumlar", desc: "Moderasyon ve spam/hakaret filtresi", fields: {
    enabled: { label: "Yorumlar açık" }, requireApproval: { label: "Yorumlar onaydan sonra yayınlansın" },
    bannedWords: { label: "Yasaklı kelimeler", kind: "textarea", hint: "Virgülle ayırın. Bu kelimeleri içeren yorumlar otomatik reddedilir." },
    maxLinks: { label: "Yorumda en fazla bağlantı" }, minLength: { label: "En az karakter" }, maxLength: { label: "En fazla karakter" },
  } },
  { key: "newsletter", label: "Bülten", desc: "E-posta bülteni aboneliği", fields: {
    enabled: { label: "Abonelik formunu göster" }, title: { label: "Başlık" }, text: { label: "Açıklama", kind: "textarea" }, consentText: { label: "Açık rıza metni", kind: "textarea" },
  } },
  { key: "cookies", label: "Çerez bildirimi", desc: "KVKK ve çerez onayı", fields: {
    bannerEnabled: { label: "Çerez bildirimini göster" }, bannerText: { label: "Bildirim metni", kind: "textarea" }, policyUrl: { label: "Politika bağlantısı" },
  } },
  { key: "sample", label: "Örnek veriler", desc: "Demo içerikleri kaldırın" },
];

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ grup?: string }> }) {
  await requirePermission("settings.manage");
  const sp = await searchParams;
  const settings = await getSettings();
  const g = GROUPS.find((x) => x.key === sp.grup) ?? GROUPS[0];
  const sampleCounts = g.key === "sample" ? await Promise.all([db.article.count({ where: { isSample: true } }), db.video.count({ where: { isSample: true } }), db.gallery.count({ where: { isSample: true } })]) : null;

  return (
    <div>
      <PageHeader title="Site ayarları" description="Sitenin tüm kimlik, tasarım, SEO ve entegrasyon ayarları." />
      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        <nav className="flex gap-1 overflow-x-auto lg:flex-col">
          {GROUPS.map((x) => (
            <Link key={x.key} href={`/admin/ayarlar?grup=${x.key}`} className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm ${x.key === g.key ? "bg-white font-semibold text-blue-700 shadow-sm" : "text-slate-600 hover:bg-white"}`}>{x.label}</Link>
          ))}
        </nav>
        <Card title={g.label}>
          <p className="-mt-2 mb-4 text-sm text-slate-500">{g.desc}</p>
          {g.key === "sample" ? (
            <div className="space-y-3 text-sm">
              <p>Kurulumda eklenen örnek içerikler &quot;Örnek veri&quot; olarak işaretlidir ve gerçek içeriklerden ayrı tutulur. Şu an: <b>{sampleCounts![0]}</b> haber, <b>{sampleCounts![1]}</b> video, <b>{sampleCounts![2]}</b> galeri.</p>
              <p><Link className="text-blue-700 underline" href="/admin/haberler?ornek=1">Örnek haberleri listele</Link></p>
              <ActionForm action={removeAllSampleDataAction}>
                <SubmitButton variant="danger" confirm="Tüm örnek veriler kalıcı olarak silinsin mi?">Tüm örnek verileri sil</SubmitButton>
              </ActionForm>
            </div>
          ) : (
            <ActionForm key={g.key} action={saveSettingsAction} className="space-y-4">
              <input type="hidden" name="group" value={g.key} />
              {Object.entries(g.fields!).map(([k, def]) => {
                const group = settings[g.key as SettingGroup] as Record<string, unknown>;
                const val = group[k];
                const defVal = (SETTING_DEFAULTS[g.key as SettingGroup] as Record<string, unknown>)[k];
                if (typeof defVal === "boolean") return <Checkbox key={k} name={k} label={def.label} hint={def.hint} defaultChecked={!!val} />;
                if (def.kind === "image") return <ImageField key={k} name={k} label={def.label} defaultValue={String(val ?? "")} />;
                if (def.kind === "textarea" || def.kind === "code") return <Field key={k} label={def.label} hint={def.hint}><Textarea name={k} rows={def.kind === "code" ? 5 : 3} defaultValue={String(val ?? "")} className={def.kind === "code" ? "font-mono text-xs" : ""} /></Field>;
                if (def.kind === "select") return <Field key={k} label={def.label} hint={def.hint}><Select name={k} defaultValue={String(val)}>{Object.entries(def.options!).map(([o, l]) => <option key={o} value={o}>{l}</option>)}</Select></Field>;
                if (def.kind === "color") return <Field key={k} label={def.label}><Input type="color" name={k} defaultValue={String(val)} className="h-10 !w-24 !p-1" /></Field>;
                return <Field key={k} label={def.label} hint={def.hint}><Input name={k} type={typeof defVal === "number" ? "number" : "text"} defaultValue={String(val ?? "")} /></Field>;
              })}
              <SubmitButton>Kaydet</SubmitButton>
            </ActionForm>
          )}
        </Card>
      </div>
    </div>
  );
}
