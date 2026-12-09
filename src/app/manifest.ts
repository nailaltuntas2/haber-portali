import type { MetadataRoute } from "next";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

// PWA altyapısı: ana ekrana eklenebilir. Çevrimdışı önbellek ve bildirimler sonraki aşamada service worker ile eklenecek.
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const s = await getSettings();
  return {
    name: s.general.siteName, short_name: s.general.siteName.slice(0, 12), description: s.seo.defaultDescription,
    start_url: "/", display: "standalone", background_color: "#ffffff", theme_color: s.theme.primaryColor, lang: "tr",
    icons: s.general.faviconUrl ? [{ src: s.general.faviconUrl, sizes: "512x512", type: "image/webp" }] : [{ src: "/favicon.ico", sizes: "any", type: "image/x-icon" }],
  };
}
