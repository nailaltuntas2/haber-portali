// Yetki tanımları. Roller yönetim panelinden düzenlenebilir; buradaki varsayılanlar ilk kurulumda kullanılır.

export const PERMISSIONS = {
  "dashboard.view": "Yönetim paneli ana ekranını görüntüle",
  "analytics.view": "İstatistik ve raporları görüntüle",
  "article.create": "Haber oluştur",
  "article.edit_own": "Kendi haberlerini düzenle",
  "article.edit_all": "Tüm haberleri düzenle",
  "article.publish": "Haber onayla ve yayınla",
  "article.delete": "Haber sil",
  "column.write": "Köşe yazısı yaz (onaya gönderir)",
  "headline.manage": "Manşet yönetimi",
  "category.manage": "Kategori yönetimi",
  "menu.manage": "Menü yönetimi",
  "video.manage": "Video yönetimi",
  "gallery.manage": "Foto galeri yönetimi",
  "media.upload": "Dosya yükle",
  "comment.moderate": "Yorum moderasyonu",
  "homepage.manage": "Ana sayfa düzeni",
  "ads.manage": "Reklam yönetimi",
  "page.manage": "Sabit sayfalar (KVKK, künye vb.)",
  "newsletter.manage": "Bülten aboneleri",
  "settings.manage": "Site ayarları, SEO ve entegrasyonlar",
  "user.manage": "Kullanıcı yönetimi",
  "role.manage": "Rol ve yetki yönetimi",
  "audit.view": "İşlem kayıtlarını görüntüle",
} as const;

export type Permission = keyof typeof PERMISSIONS;

export const DEFAULT_ROLES: {
  key: string;
  name: string;
  description: string;
  permissions: (Permission | "*")[];
}[] = [
  { key: "SUPER_ADMIN", name: "Süper Yönetici", description: "Tüm yetkiler", permissions: ["*"] },
  {
    key: "ADMIN",
    name: "Yönetici",
    description: "Rol yönetimi dışında tüm yetkiler",
    permissions: (Object.keys(PERMISSIONS) as Permission[]).filter((p) => p !== "role.manage"),
  },
  {
    key: "EDITOR",
    name: "Editör",
    description: "İçerik, kategori, manşet, video ve galeri yönetimi",
    permissions: [
      "dashboard.view", "analytics.view", "article.create", "article.edit_own", "article.edit_all",
      "article.publish", "article.delete", "headline.manage", "category.manage", "menu.manage",
      "video.manage", "gallery.manage", "media.upload", "comment.moderate", "homepage.manage",
    ],
  },
  {
    key: "NEWS_EDITOR",
    name: "Haber Editörü",
    description: "Haber düzenleme, onaylama ve yayınlama",
    permissions: [
      "dashboard.view", "article.create", "article.edit_own", "article.edit_all", "article.publish",
      "headline.manage", "media.upload", "comment.moderate",
    ],
  },
  {
    key: "REPORTER",
    name: "Muhabir",
    description: "Haber yazar, editör onayına gönderir",
    permissions: ["dashboard.view", "article.create", "article.edit_own", "media.upload"],
  },
  {
    key: "VIDEO_EDITOR",
    name: "Video Editörü",
    description: "Video ve galeri yönetimi",
    permissions: ["dashboard.view", "video.manage", "gallery.manage", "media.upload"],
  },
  {
    key: "COLUMNIST",
    name: "Köşe Yazarı",
    description: "Köşe yazısı yazar, editör onayıyla yayınlanır",
    permissions: ["dashboard.view", "column.write", "media.upload"],
  },
  {
    key: "ANALYST",
    name: "Analiz ve Raporlama Yetkilisi",
    description: "İstatistikleri görüntüler",
    permissions: ["dashboard.view", "analytics.view"],
  },
];

export function hasPermission(perms: string[] | undefined, p: Permission): boolean {
  if (!perms) return false;
  return perms.includes("*") || perms.includes(p);
}
