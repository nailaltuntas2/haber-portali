import type { HomeSectionType } from "@prisma/client";

export const SECTION_TYPES: Record<HomeSectionType, string> = {
  HEADLINE: "Manşet", FEATURED_GRID: "Büyük görselli haber kartları", TODAY_HIGHLIGHTS: "Günün öne çıkanları",
  LATEST: "Son eklenen haberler", BREAKING_LIST: "Son dakika listesi", MOST_READ: "En çok okunanlar",
  CATEGORY: "Kategori bloğu", VIDEOS: "Video haberler", GALLERIES: "Foto galeriler", COLUMNISTS: "Köşe yazarları",
  SPECIAL: "Özel dosyalar ve röportajlar", NEWSLETTER: "Bülten aboneliği", SOCIAL: "Sosyal medya bağlantıları",
  AD: "Reklam alanı", CUSTOM_HTML: "Özel HTML bloğu",
};

export const PLACEMENT_LABELS: Record<string, string> = {
  header: "Üst alan (logo yanı)", home_top: "Ana sayfa üst banner", home_middle: "Ana sayfa orta banner", home_bottom: "Ana sayfa alt banner",
  article_inline: "Haber içi (metin arası)", article_bottom: "Haber altı", sidebar: "Yan sütun", category_top: "Kategori sayfası üst",
  mobile_sticky: "Mobil sabit alt", video_preroll: "Video öncesi (yüklenen videolar)",
};
