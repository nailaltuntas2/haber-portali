import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { hasPermission, type Permission } from "@/lib/permissions";
import { logoutAction } from "../_actions/auth";
import { getSettings } from "@/lib/settings";
import { AdminNav } from "@/components/admin/nav";

export const metadata = { title: { default: "Yönetim Paneli", template: "%s · Yönetim" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const NAV: { group: string; items: { href: string; label: string; perm: Permission | Permission[] }[] }[] = [
  { group: "Genel", items: [{ href: "/admin", label: "Gösterge Paneli", perm: "dashboard.view" }] },
  {
    group: "İçerik",
    items: [
      { href: "/admin/haberler", label: "Haberler", perm: ["article.create", "article.edit_all", "column.write"] },
      { href: "/admin/haberler/yeni", label: "Haber Ekle", perm: ["article.create", "column.write"] },
      { href: "/admin/mansetler", label: "Manşet Yönetimi", perm: "headline.manage" },
      { href: "/admin/videolar", label: "Videolar", perm: "video.manage" },
      { href: "/admin/galeriler", label: "Foto Galeriler", perm: "gallery.manage" },
      { href: "/admin/yorumlar", label: "Yorumlar", perm: "comment.moderate" },
      { href: "/admin/medya", label: "Medya Kütüphanesi", perm: "media.upload" },
    ],
  },
  {
    group: "Site Yapısı",
    items: [
      { href: "/admin/ana-sayfa", label: "Ana Sayfa Düzeni", perm: "homepage.manage" },
      { href: "/admin/kategoriler", label: "Kategoriler", perm: "category.manage" },
      { href: "/admin/menuler", label: "Menüler", perm: "menu.manage" },
      { href: "/admin/sayfalar", label: "Sabit Sayfalar", perm: "page.manage" },
      { href: "/admin/reklamlar", label: "Reklam Alanları", perm: "ads.manage" },
      { href: "/admin/ayarlar", label: "Site Ayarları", perm: "settings.manage" },
    ],
  },
  {
    group: "Kullanıcılar ve Raporlar",
    items: [
      { href: "/admin/kullanicilar", label: "Kullanıcılar", perm: "user.manage" },
      { href: "/admin/roller", label: "Roller ve Yetkiler", perm: "role.manage" },
      { href: "/admin/bulten", label: "Bülten Aboneleri", perm: "newsletter.manage" },
      { href: "/admin/islem-kayitlari", label: "İşlem Kayıtları", perm: "audit.view" },
    ],
  },
];

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const s = await getSettings();
  const nav = NAV.map((g) => ({
    group: g.group,
    items: g.items.filter((i) => (Array.isArray(i.perm) ? i.perm : [i.perm]).some((p) => hasPermission(user.permissions, p))),
  })).filter((g) => g.items.length);

  return (
    <div className="min-h-screen bg-slate-100 lg:flex">
      <AdminNav nav={nav} siteName={s.general.siteName} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 lg:px-8">
          <Link href="/" target="_blank" className="text-sm text-slate-500 hover:text-slate-900">Siteyi görüntüle ↗</Link>
          <div className="flex items-center gap-3 text-sm">
            <Link href="/admin/profil" className="text-right">
              <span className="block font-medium text-slate-800">{user.name}</span>
              <span className="block text-xs text-slate-500">{user.role.name}</span>
            </Link>
            <form action={logoutAction}><button className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-50">Çıkış</button></form>
          </div>
        </header>
        {!user.twoFactorEnabled && hasPermission(user.permissions, "settings.manage") && (
          <div className="bg-amber-50 px-4 py-2 text-sm text-amber-800 lg:px-8">
            Hesabınızda iki aşamalı doğrulama kapalı. <Link href="/admin/profil" className="font-semibold underline">Şimdi etkinleştirin</Link>.
          </div>
        )}
        <main className="flex-1 p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
