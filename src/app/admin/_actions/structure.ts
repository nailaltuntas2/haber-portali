"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { toSlug, RESERVED_SLUGS } from "@/lib/slug";
import { sanitizeArticleHtml } from "@/lib/sanitize";
import { coerceGroup, SETTING_DEFAULTS, type SettingGroup } from "@/lib/settings";
import { fromLocalInput } from "@/lib/format";
import type { ActionState } from "@/components/admin/forms";
import type { HomeSectionType, MenuLocation, AdType, AdDevice } from "@prisma/client";

const s = (fd: FormData, k: string, max = 500) => {
  const v = String(fd.get(k) ?? "").trim();
  return v ? v.slice(0, max) : null;
};
const n = (fd: FormData, k: string, d = 0) => (Number.isFinite(Number(fd.get(k))) && fd.get(k) !== "" ? Number(fd.get(k)) : d);
const b = (fd: FormData, k: string) => fd.get(k) === "on";
const refresh = () => revalidatePath("/", "layout");

// ---------------- Sıralama (yukarı/aşağı) ----------------
type Orderable = "category" | "menuItem" | "homeSection" | "video" | "page";
const ORDER_PERM = { category: "category.manage", menuItem: "menu.manage", homeSection: "homepage.manage", video: "video.manage", page: "page.manage" } as const;

export async function moveAction(fd: FormData) {
  const model = String(fd.get("model")) as Orderable;
  if (!(model in ORDER_PERM)) return;
  const u = await requirePermission(ORDER_PERM[model]);
  const id = String(fd.get("id"));
  const dir = fd.get("dir") === "up" ? -1 : 1;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const m = (db as any)[model];
  const item = await m.findUnique({ where: { id } });
  if (!item) return;
  const scope: Record<string, unknown> = {};
  if ("parentId" in item) scope.parentId = item.parentId;
  if ("location" in item) scope.location = item.location;
  const siblings: { id: string; order: number }[] = await m.findMany({ where: scope, orderBy: [{ order: "asc" }], select: { id: true, order: true } });
  const idx = siblings.findIndex((x) => x.id === id);
  const j = idx + dir;
  if (j < 0 || j >= siblings.length) return;
  [siblings[idx], siblings[j]] = [siblings[j], siblings[idx]];
  await db.$transaction(siblings.map((x, i) => m.update({ where: { id: x.id }, data: { order: i } })));
  await audit(u.id, `${model}.reorder`, { entityType: model, entityId: id, summary: "Sıralama değiştirildi" });
  refresh();
}

// ---------------- Kategoriler ----------------
export async function saveCategoryAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await requirePermission("category.manage");
  const id = s(fd, "id");
  const name = s(fd, "name", 80);
  if (!name) return { error: "Kategori adı zorunlu." };
  const slug = toSlug(s(fd, "slug") || name);
  if (RESERVED_SLUGS.has(slug)) return { error: `"${slug}" adresi sistem tarafından kullanılıyor, başka bir adres seçin.` };
  const clash = await db.category.findFirst({ where: { slug, NOT: { id: id ?? "" } } });
  if (clash) return { error: "Bu adres başka bir kategoride kullanılıyor." };
  const parentId = s(fd, "parentId");
  if (parentId && parentId === id) return { error: "Kategori kendisinin alt kategorisi olamaz." };
  const data = {
    name, slug, parentId, description: s(fd, "description", 1000), imageUrl: s(fd, "imageUrl", 1000), color: s(fd, "color", 20),
    isActive: b(fd, "isActive"), seoTitle: s(fd, "seoTitle", 200), seoDescription: s(fd, "seoDescription", 320),
  };
  if (id) await db.category.update({ where: { id }, data });
  else {
    const max = await db.category.aggregate({ where: { parentId }, _max: { order: true } });
    const c = await db.category.create({ data: { ...data, order: (max._max.order ?? -1) + 1 } });
    // Yeni ana kategori otomatik olarak menünün sonuna eklensin mi?
    if (b(fd, "addToMenu")) {
      const parentMenu = parentId ? await db.menuItem.findFirst({ where: { categoryId: parentId, location: "HEADER" } }) : null;
      const mmax = await db.menuItem.aggregate({ where: { location: "HEADER", parentId: parentMenu?.id ?? null }, _max: { order: true } });
      await db.menuItem.create({ data: { label: name, categoryId: c.id, parentId: parentMenu?.id ?? null, location: "HEADER", order: (mmax._max.order ?? -1) + 1 } });
    }
  }
  await audit(u.id, id ? "category.update" : "category.create", { entityType: "category", entityId: id ?? undefined, summary: `Kategori ${id ? "güncellendi" : "oluşturuldu"}: ${name}` });
  refresh();
  if (!id) return { ok: true, message: "Kategori oluşturuldu." };
  redirect("/admin/kategoriler?ok=1");
}

export async function deleteCategoryAction(fd: FormData) {
  const u = await requirePermission("category.manage");
  const id = String(fd.get("id"));
  const c = await db.category.delete({ where: { id } });
  await audit(u.id, "category.delete", { entityType: "category", entityId: id, summary: `Kategori silindi: ${c.name}` });
  refresh();
  redirect("/admin/kategoriler");
}

// ---------------- Menüler ----------------
export async function saveMenuItemAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await requirePermission("menu.manage");
  const id = s(fd, "id");
  const label = s(fd, "label", 60);
  if (!label) return { error: "Menü adı zorunlu." };
  const categoryId = s(fd, "categoryId");
  const url = s(fd, "url", 500);
  if (!categoryId && !url) return { error: "Bir kategori seçin ya da bağlantı girin." };
  if (url && !/^(\/|https?:\/\/)/.test(url)) return { error: "Bağlantı / ile ya da https:// ile başlamalı." };
  const location = (s(fd, "location") || "HEADER") as MenuLocation;
  const parentId = s(fd, "parentId");
  const data = { label, categoryId, url: categoryId ? null : url, location, parentId: parentId === id ? null : parentId, icon: s(fd, "icon", 30), isActive: b(fd, "isActive"), openInNewTab: b(fd, "openInNewTab"), highlight: b(fd, "highlight") };
  if (id) await db.menuItem.update({ where: { id }, data });
  else {
    const max = await db.menuItem.aggregate({ where: { location, parentId: data.parentId }, _max: { order: true } });
    await db.menuItem.create({ data: { ...data, order: (max._max.order ?? -1) + 1 } });
  }
  await audit(u.id, "menu.save", { entityType: "menu", summary: `Menü öğesi kaydedildi: ${label}` });
  refresh();
  if (id) redirect(`/admin/menuler?konum=${location}`);
  return { ok: true, message: "Menü öğesi eklendi." };
}

export async function deleteMenuItemAction(fd: FormData) {
  const u = await requirePermission("menu.manage");
  const m = await db.menuItem.delete({ where: { id: String(fd.get("id")) } });
  await audit(u.id, "menu.delete", { entityType: "menu", summary: `Menü öğesi silindi: ${m.label}` });
  refresh();
}

// ---------------- Ana sayfa bölümleri ----------------
export async function saveHomeSectionAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await requirePermission("homepage.manage");
  const id = s(fd, "id");
  const type = s(fd, "type") as HomeSectionType;
  const title = s(fd, "title", 120) || "Bölüm";
  const config: Record<string, string> = {};
  if (s(fd, "placement")) config.placement = s(fd, "placement")!;
  if (fd.has("html")) config.html = String(fd.get("html") || "").slice(0, 20000);
  if (s(fd, "moreLink")) config.moreLink = s(fd, "moreLink")!;
  const data = {
    type, title, categoryId: s(fd, "categoryId"), itemCount: Math.min(30, Math.max(1, n(fd, "itemCount", 6))),
    layout: s(fd, "layout") || "grid", background: s(fd, "background"), accentColor: s(fd, "accentColor", 20), isVisible: b(fd, "isVisible"), config,
  };
  if (type === "CATEGORY" && !data.categoryId) return { error: "Kategori bloğu için kategori seçin." };
  if (id) await db.homeSection.update({ where: { id }, data });
  else {
    const max = await db.homeSection.aggregate({ _max: { order: true } });
    await db.homeSection.create({ data: { ...data, order: (max._max.order ?? -1) + 1 } });
  }
  await audit(u.id, "homepage.save", { entityType: "homeSection", summary: `Ana sayfa bölümü kaydedildi: ${title}` });
  refresh();
  if (id) redirect("/admin/ana-sayfa?ok=1");
  return { ok: true, message: "Bölüm eklendi." };
}

export async function toggleHomeSectionAction(fd: FormData) {
  const u = await requirePermission("homepage.manage");
  const id = String(fd.get("id"));
  const sec = await db.homeSection.findUniqueOrThrow({ where: { id } });
  await db.homeSection.update({ where: { id }, data: { isVisible: !sec.isVisible } });
  await audit(u.id, "homepage.toggle", { entityType: "homeSection", entityId: id, summary: `${sec.title} ${sec.isVisible ? "gizlendi" : "gösterildi"}` });
  refresh();
}

export async function deleteHomeSectionAction(fd: FormData) {
  const u = await requirePermission("homepage.manage");
  const sec = await db.homeSection.delete({ where: { id: String(fd.get("id")) } });
  await audit(u.id, "homepage.delete", { entityType: "homeSection", summary: `Ana sayfa bölümü silindi: ${sec.title}` });
  refresh();
}

// ---------------- Reklamlar ----------------
export async function saveAdAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await requirePermission("ads.manage");
  const id = s(fd, "id");
  const name = s(fd, "name", 120);
  const placement = s(fd, "placement", 40);
  if (!name || !placement) return { error: "Ad ve yerleşim zorunlu." };
  const type = (s(fd, "type") || "IMAGE") as AdType;
  const linkUrl = s(fd, "linkUrl", 1000);
  if (linkUrl && !/^https?:\/\//.test(linkUrl)) return { error: "Bağlantı https:// ile başlamalı." };
  const data = {
    name, placement, type, imageUrl: s(fd, "imageUrl", 1000), linkUrl, code: type === "CODE" ? String(fd.get("code") || "").slice(0, 20000) : null,
    videoUrl: s(fd, "videoUrl", 1000), skipAfter: n(fd, "skipAfter", 5), device: (s(fd, "device") || "ALL") as AdDevice,
    categoryId: s(fd, "categoryId"), isActive: b(fd, "isActive"), priority: n(fd, "priority", 0),
    startsAt: fromLocalInput(s(fd, "startsAt")), endsAt: fromLocalInput(s(fd, "endsAt")),
  };
  if (id) await db.adSlot.update({ where: { id }, data });
  else await db.adSlot.create({ data });
  await audit(u.id, "ads.save", { entityType: "ad", entityId: id ?? undefined, summary: `Reklam kaydedildi: ${name}` });
  refresh();
  redirect("/admin/reklamlar?ok=1");
}

export async function deleteAdAction(fd: FormData) {
  const u = await requirePermission("ads.manage");
  const ad = await db.adSlot.delete({ where: { id: String(fd.get("id")) } });
  await audit(u.id, "ads.delete", { entityType: "ad", summary: `Reklam silindi: ${ad.name}` });
  refresh();
  redirect("/admin/reklamlar");
}

// ---------------- Sabit sayfalar ----------------
export async function savePageAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await requirePermission("page.manage");
  const id = s(fd, "id");
  const title = s(fd, "title", 150);
  if (!title) return { error: "Başlık zorunlu." };
  const slug = toSlug(s(fd, "slug") || title);
  if (await db.page.findFirst({ where: { slug, NOT: { id: id ?? "" } } })) return { error: "Bu adres kullanılıyor." };
  const data = { title, slug, content: sanitizeArticleHtml(String(fd.get("content") || "")), showInFooter: b(fd, "showInFooter"), isActive: b(fd, "isActive"), seoDescription: s(fd, "seoDescription", 320) };
  if (id) await db.page.update({ where: { id }, data });
  else await db.page.create({ data: { ...data, order: (await db.page.count()) } });
  await audit(u.id, "page.save", { entityType: "page", summary: `Sayfa kaydedildi: ${title}` });
  refresh();
  redirect("/admin/sayfalar?ok=1");
}

export async function deletePageAction(fd: FormData) {
  const u = await requirePermission("page.manage");
  const p = await db.page.delete({ where: { id: String(fd.get("id")) } });
  await audit(u.id, "page.delete", { entityType: "page", summary: `Sayfa silindi: ${p.title}` });
  refresh();
  redirect("/admin/sayfalar");
}

// ---------------- Site ayarları ----------------
export async function saveSettingsAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await requirePermission("settings.manage");
  const group = String(fd.get("group")) as SettingGroup;
  if (!(group in SETTING_DEFAULTS)) return { error: "Geçersiz ayar grubu." };
  const value = coerceGroup(group, fd);
  if (group === "integrations" && value.ga4MeasurementId && !/^G-[A-Z0-9]+$/.test(String(value.ga4MeasurementId))) return { error: "GA4 ölçüm kimliği G-XXXXXXX biçiminde olmalı." };
  if (group === "integrations" && value.adsenseClientId && !/^ca-pub-\d+$/.test(String(value.adsenseClientId))) return { error: "AdSense yayıncı kimliği ca-pub-XXXXXXXX biçiminde olmalı." };
  if (group === "theme") {
    for (const k of ["primaryColor", "accentColor"]) if (value[k] && !/^#[0-9a-fA-F]{6}$/.test(String(value[k]))) return { error: "Renkler #RRGGBB biçiminde olmalı." };
  }
  await db.setting.upsert({ where: { key: group }, update: { value: value as object }, create: { key: group, value: value as object } });
  await audit(u.id, `settings.${group}`, { entityType: "setting", entityId: group, summary: `Site ayarları güncellendi (${group})` });
  refresh();
  return { ok: true, message: "Ayarlar kaydedildi." };
}
