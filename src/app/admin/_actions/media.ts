"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { toSlug, uniqueSlug } from "@/lib/slug";
import { parseVideoUrl, fetchOEmbed, PROVIDER_LABEL } from "@/lib/video";
import { fromLocalInput } from "@/lib/format";
import { removeStored } from "@/lib/storage";
import type { ActionState } from "@/components/admin/forms";
import type { VideoStatus, CommentStatus } from "@prisma/client";

const s = (fd: FormData, k: string, max = 500) => {
  const v = String(fd.get(k) ?? "").trim();
  return v ? v.slice(0, max) : null;
};
const b = (fd: FormData, k: string) => fd.get(k) === "on";
const refresh = () => revalidatePath("/", "layout");

// ---------------- Video ----------------
/** Önizleme: bağlantıdan kaynağı algılar, resmi oEmbed ile başlık/kapak bilgisini getirir. */
export async function detectVideoAction(url: string) {
  await requirePermission("video.manage");
  const p = parseVideoUrl(url);
  if (!p) return { error: "Bağlantı tanınmadı. Geçerli bir video adresi ya da iframe kodu girin." };
  const meta = await fetchOEmbed(p);
  return { ...p, providerLabel: PROVIDER_LABEL[p.provider], title: meta?.title ?? null, thumbnail: meta?.thumbnail ?? p.thumbnail };
}

export async function saveVideoAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await requirePermission("video.manage");
  const id = s(fd, "id");
  const title = s(fd, "title", 250);
  if (!title) return { error: "Video başlığı zorunlu." };
  const source = s(fd, "sourceUrl", 3000);
  if (!source) return { error: "Video bağlantısı ya da yüklenen dosya zorunlu." };
  const parsed = parseVideoUrl(source);
  if (!parsed) return { error: "Video bağlantısı tanınmadı." };
  const licenseNote = s(fd, "licenseNote", 500);
  if (parsed.provider === "UPLOAD" && !licenseNote) return { error: "Yüklenen / doğrudan dosya videoları için lisans ve kullanım hakkı bilgisi zorunludur." };
  const existing = id ? await db.video.findUnique({ where: { id } }) : null;
  const slug = existing?.slug ?? (await uniqueSlug(s(fd, "slug") || title, async (x) => !!(await db.video.findUnique({ where: { slug: x } }))));
  const status = (s(fd, "status") || "DRAFT") as VideoStatus;
  const publishedAt = fromLocalInput(s(fd, "publishedAt")) ?? existing?.publishedAt ?? (status === "PUBLISHED" ? new Date() : null);
  const data = {
    title, slug, description: s(fd, "description", 5000), thumbnail: s(fd, "thumbnail", 1000) ?? parsed.thumbnail,
    sourceUrl: parsed.sourceUrl, provider: parsed.provider, providerVideoId: parsed.providerVideoId, embedUrl: parsed.embedUrl,
    duration: s(fd, "duration", 20), categoryId: s(fd, "categoryId"), articleId: s(fd, "articleId"), status, publishedAt,
    isFeatured: b(fd, "isFeatured"), licenseNote,
  };
  const saved = existing ? await db.video.update({ where: { id: existing.id }, data }) : await db.video.create({ data: { ...data, createdById: u.id, order: 0 } });
  await audit(u.id, existing ? "video.update" : "video.create", { entityType: "video", entityId: saved.id, summary: `Video ${existing ? "güncellendi" : "eklendi"}: ${title} (${status})` });
  refresh();
  if (!existing) redirect(`/admin/videolar/${saved.id}?kaydedildi=1`);
  return { ok: true, message: "Video kaydedildi." };
}

export async function setVideoStatusAction(fd: FormData) {
  const u = await requirePermission("video.manage");
  const id = String(fd.get("id"));
  const status = String(fd.get("status")) as VideoStatus;
  const v = await db.video.update({ where: { id }, data: { status, ...(status === "PUBLISHED" ? { publishedAt: new Date() } : {}) } });
  await audit(u.id, `video.status.${status.toLowerCase()}`, { entityType: "video", entityId: id, summary: `Video durumu: ${v.title} → ${status}` });
  refresh();
}

export async function deleteVideoAction(fd: FormData) {
  const u = await requirePermission("video.manage");
  const v = await db.video.delete({ where: { id: String(fd.get("id")) } });
  await audit(u.id, "video.delete", { entityType: "video", summary: `Video silindi: ${v.title}` });
  refresh();
  redirect("/admin/videolar");
}

// ---------------- Galeri ----------------
export async function saveGalleryAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await requirePermission("gallery.manage");
  const id = s(fd, "id");
  const title = s(fd, "title", 250);
  if (!title) return { error: "Galeri başlığı zorunlu." };
  let images: { url: string; caption?: string; alt?: string }[] = [];
  try { images = JSON.parse(String(fd.get("images") || "[]")); } catch { /* boş */ }
  images = images.filter((i) => i?.url).slice(0, 200);
  const existing = id ? await db.gallery.findUnique({ where: { id } }) : null;
  const slug = existing?.slug ?? (await uniqueSlug(title, async (x) => !!(await db.gallery.findUnique({ where: { slug: x } }))));
  const isPublished = b(fd, "isPublished");
  const data = {
    title, slug, description: s(fd, "description", 3000), coverImage: s(fd, "coverImage", 1000) ?? images[0]?.url ?? null,
    categoryId: s(fd, "categoryId"), articleId: s(fd, "articleId"), isPublished,
    publishedAt: isPublished ? existing?.publishedAt ?? new Date() : existing?.publishedAt ?? null,
  };
  const imgCreate = images.map((im, i) => ({ url: im.url, caption: im.caption || null, alt: im.alt || null, order: i }));
  const saved = existing
    ? await db.gallery.update({ where: { id: existing.id }, data: { ...data, images: { deleteMany: {}, create: imgCreate } } })
    : await db.gallery.create({ data: { ...data, createdById: u.id, images: { create: imgCreate } } });
  await audit(u.id, existing ? "gallery.update" : "gallery.create", { entityType: "gallery", entityId: saved.id, summary: `Galeri kaydedildi: ${title} (${images.length} fotoğraf)` });
  refresh();
  if (!existing) redirect(`/admin/galeriler/${saved.id}?kaydedildi=1`);
  return { ok: true, message: "Galeri kaydedildi." };
}

export async function deleteGalleryAction(fd: FormData) {
  const u = await requirePermission("gallery.manage");
  const g = await db.gallery.delete({ where: { id: String(fd.get("id")) } });
  await audit(u.id, "gallery.delete", { entityType: "gallery", summary: `Galeri silindi: ${g.title}` });
  refresh();
  redirect("/admin/galeriler");
}

// ---------------- Yorumlar ----------------
export async function moderateCommentsAction(fd: FormData) {
  const u = await requirePermission("comment.moderate");
  const ids = fd.getAll("ids").map(String);
  const op = String(fd.get("op"));
  if (!ids.length) return;
  if (op === "delete") await db.comment.deleteMany({ where: { id: { in: ids } } });
  else if (["APPROVED", "REJECTED", "SPAM", "PENDING"].includes(op)) await db.comment.updateMany({ where: { id: { in: ids } }, data: { status: op as CommentStatus } });
  await audit(u.id, `comment.${op.toLowerCase()}`, { entityType: "comment", summary: `${ids.length} yorum: ${op}` });
  refresh();
}

// ---------------- Manşet ----------------
export async function headlineAction(fd: FormData) {
  const u = await requirePermission("headline.manage");
  const id = String(fd.get("id"));
  const op = String(fd.get("op"));
  const list = await db.article.findMany({ where: { isHeadline: true, status: { in: ["PUBLISHED", "SCHEDULED"] } }, orderBy: [{ headlineOrder: "asc" }, { publishedAt: "desc" }], select: { id: true } });
  let ids = list.map((x) => x.id);
  if (op === "add") { if (!ids.includes(id)) ids = fd.get("pos") === "top" ? [id, ...ids] : [...ids, id]; }
  else if (op === "remove") ids = ids.filter((x) => x !== id);
  else if (op === "up" || op === "down") {
    const i = ids.indexOf(id);
    const j = op === "up" ? i - 1 : i + 1;
    if (i >= 0 && j >= 0 && j < ids.length) [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  await db.$transaction([
    ...(op === "remove" ? [db.article.update({ where: { id }, data: { isHeadline: false } })] : []),
    ...ids.map((x, i) => db.article.update({ where: { id: x }, data: { isHeadline: true, headlineOrder: i } })),
  ]);
  await audit(u.id, `headline.${op}`, { entityType: "article", entityId: id, summary: `Manşet düzenlendi (${op})` });
  refresh();
}

// ---------------- Medya ----------------
export async function deleteMediaAction(fd: FormData) {
  const u = await requirePermission("media.upload");
  const m = await db.media.delete({ where: { id: String(fd.get("id")) } });
  await removeStored(m.storageKey);
  await audit(u.id, "media.delete", { entityType: "media", summary: `Dosya silindi: ${m.originalName ?? m.url}` });
  revalidatePath("/admin/medya");
}

export async function toSlugAction(t: string) {
  return toSlug(t);
}
