"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser, can, type CurrentUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { sanitizeArticleHtml, stripHtml } from "@/lib/sanitize";
import { toSlug, uniqueSlug } from "@/lib/slug";
import { fromLocalInput } from "@/lib/format";
import type { ActionState } from "@/components/admin/forms";
import type { ArticleStatus, ArticleType, Prisma } from "@prisma/client";

const str = (fd: FormData, k: string, max = 500) => {
  const v = String(fd.get(k) ?? "").trim();
  return v ? v.slice(0, max) : null;
};
const bool = (fd: FormData, k: string) => fd.get(k) === "on";

function canEdit(u: CurrentUser, a: { createdById: string | null; authorId: string | null; status: ArticleStatus }) {
  if (can(u, "article.edit_all")) return true;
  const mine = a.createdById === u.id || a.authorId === u.id;
  // Yayındaki haberi yalnızca yayın yetkisi olan düzenleyebilir
  if (mine && (can(u, "article.edit_own") || can(u, "column.write")) && (a.status !== "PUBLISHED" || can(u, "article.publish"))) return true;
  return false;
}

export async function saveArticleAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await requireUser();
  if (!can(u, "article.create") && !can(u, "column.write")) return { error: "Haber oluşturma yetkiniz yok." };
  const id = str(fd, "id");
  const existing = id ? await db.article.findUnique({ where: { id } }) : null;
  if (id && !existing) return { error: "Haber bulunamadı." };
  if (existing && !canEdit(u, existing)) return { error: "Bu haberi düzenleme yetkiniz yok." };

  const title = str(fd, "title", 250);
  if (!title) return { error: "Başlık zorunludur." };
  const onlyColumnist = !can(u, "article.create") && can(u, "column.write");
  const type = (onlyColumnist ? "COLUMN" : (str(fd, "type") as ArticleType) || "NEWS") as ArticleType;
  const content = sanitizeArticleHtml(String(fd.get("content") || ""));
  const intent = String(fd.get("intent") || "draft");
  const publishedAtInput = fromLocalInput(str(fd, "publishedAt"));
  const aiAssisted = bool(fd, "aiAssisted");

  // Durum belirleme
  let status: ArticleStatus = existing?.status ?? "DRAFT";
  let publishedAt = publishedAtInput ?? existing?.publishedAt ?? null;
  const canPublish = can(u, "article.publish");
  if (intent === "draft") status = "DRAFT";
  else if (intent === "review") status = "REVIEW";
  else if (intent === "publish") {
    if (!canPublish) status = "REVIEW";
    else {
      publishedAt = publishedAtInput ?? (existing?.status === "PUBLISHED" ? existing.publishedAt : new Date());
      status = publishedAt && publishedAt > new Date() ? "SCHEDULED" : "PUBLISHED";
    }
  } else if (intent === "archive") {
    if (!canPublish) return { error: "Arşivleme yetkiniz yok." };
    status = "ARCHIVED";
  } else if (intent === "unpublish") {
    if (!canPublish) return { error: "Yayından kaldırma yetkiniz yok." };
    status = "DRAFT";
  } else if (intent === "save") {
    // mevcut durumu koru; yayın yetkisi olmayan kullanıcı yayındaki haberi değiştiremez (canEdit kontrol eder)
    if (status === "SCHEDULED" && publishedAt && publishedAt <= new Date() && canPublish) status = "PUBLISHED";
  }
  if (status === "PUBLISHED" && !content && type !== "NEWS") return { error: "İçerik boş olamaz." };

  const slugInput = str(fd, "slug", 150);
  const desiredSlug = toSlug(slugInput || title);
  const slug = existing && existing.slug === desiredSlug ? existing.slug
    : await uniqueSlug(desiredSlug, async (s) => !!(await db.article.findFirst({ where: { slug: s, NOT: { id: id ?? "" } }, select: { id: true } })));

  const categoryId = str(fd, "categoryId");
  const subcategoryId = str(fd, "subcategoryId");
  let authorId = str(fd, "authorId") ?? existing?.authorId ?? u.id;
  if (onlyColumnist || (!can(u, "article.edit_all") && !can(u, "user.manage"))) authorId = existing?.authorId ?? u.id;

  // Ek fotoğraflar
  let images: { url: string; caption?: string | null; alt?: string | null }[] = [];
  try {
    images = JSON.parse(String(fd.get("images") || "[]"));
  } catch {
    images = [];
  }
  images = images.filter((i) => typeof i?.url === "string" && i.url).slice(0, 60);

  // Etiketler
  const tagNames = Array.from(new Set(String(fd.get("tags") || "").split(",").map((t) => t.trim()).filter(Boolean))).slice(0, 20);
  const tagIds: string[] = [];
  for (const name of tagNames) {
    const s = toSlug(name);
    const t = await db.tag.upsert({ where: { slug: s }, update: {}, create: { name: name.slice(0, 60), slug: s } });
    tagIds.push(t.id);
  }

  const flags = can(u, "article.publish") || can(u, "headline.manage")
    ? { isHeadline: bool(fd, "isHeadline"), isBreaking: bool(fd, "isBreaking"), isFeatured: bool(fd, "isFeatured"), isSponsored: bool(fd, "isSponsored"), isSpecial: bool(fd, "isSpecial") }
    : {};

  const becamePublished = (status === "PUBLISHED" || status === "SCHEDULED") && existing?.status !== status;
  // Yapay zekâ destekli içerik editör onayı olmadan yayınlanamaz
  if (aiAssisted && (status === "PUBLISHED" || status === "SCHEDULED") && !canPublish) status = "REVIEW";

  const data: Prisma.ArticleUncheckedCreateInput = {
    type, title, slug,
    seoTitle: str(fd, "seoTitle", 200),
    summary: str(fd, "summary", 600),
    content,
    coverImage: str(fd, "coverImage", 1000),
    coverAlt: str(fd, "coverAlt", 250),
    headlineImage: str(fd, "headlineImage", 1000),
    headlineTitle: str(fd, "headlineTitle", 250),
    categoryId, subcategoryId, authorId,
    source: str(fd, "source", 200),
    status, publishedAt,
    contentUpdatedAt: existing?.status === "PUBLISHED" ? new Date() : existing?.contentUpdatedAt ?? null,
    allowComments: bool(fd, "allowComments"),
    videoUrl: str(fd, "videoUrl", 1000),
    socialTitle: str(fd, "socialTitle", 200),
    socialDescription: str(fd, "socialDescription", 400),
    socialImage: str(fd, "socialImage", 1000),
    seoDescription: str(fd, "seoDescription", 320) ?? (str(fd, "summary", 600) || stripHtml(content).slice(0, 160)),
    seoKeywords: str(fd, "seoKeywords", 300),
    aiAssisted,
    updatedById: u.id,
    ...flags,
    ...(becamePublished && canPublish ? { publishedById: u.id, approvedById: u.id, approvedAt: new Date() } : {}),
  };

  let saved;
  if (existing) {
    saved = await db.article.update({
      where: { id: existing.id },
      data: {
        ...data,
        tags: { deleteMany: {}, create: tagIds.map((tagId) => ({ tagId })) },
        images: { deleteMany: {}, create: images.map((im, i) => ({ url: im.url, caption: im.caption || null, alt: im.alt || null, order: i })) },
      },
    });
  } else {
    saved = await db.article.create({
      data: {
        ...data, createdById: u.id,
        tags: { create: tagIds.map((tagId) => ({ tagId })) },
        images: { create: images.map((im, i) => ({ url: im.url, caption: im.caption || null, alt: im.alt || null, order: i })) },
      },
    });
  }
  const verb = !existing ? "article.create" : status !== existing.status ? `article.status.${status.toLowerCase()}` : "article.update";
  await audit(u.id, verb, { entityType: "article", entityId: saved.id, summary: `${!existing ? "Haber oluşturdu" : "Haberi güncelledi"}: ${title} (${status})` });
  revalidatePath("/", "layout");
  if (!existing) redirect(`/admin/haberler/${saved.id}?kaydedildi=1`);
  return { ok: true, message: status === "REVIEW" && intent === "publish" ? "Haber editör onayına gönderildi." : status === "SCHEDULED" ? "Haber planlandı; yayın saatinde otomatik yayına girecek." : "Kaydedildi." };
}

export async function deleteArticleAction(fd: FormData) {
  const u = await requireUser();
  const id = String(fd.get("id"));
  const a = await db.article.findUnique({ where: { id } });
  if (!a) redirect("/admin/haberler");
  const own = (a.createdById === u.id || a.authorId === u.id) && a.status !== "PUBLISHED";
  if (!can(u, "article.delete") && !own) redirect("/admin/haberler?hata=yetki");
  await db.article.delete({ where: { id } });
  await audit(u.id, "article.delete", { entityType: "article", entityId: id, summary: `Haberi sildi: ${a.title}` });
  revalidatePath("/", "layout");
  redirect("/admin/haberler?silindi=1");
}

export async function bulkArticlesAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await requireUser();
  const ids = fd.getAll("ids").map(String).slice(0, 500);
  const op = String(fd.get("op") || "");
  if (!ids.length) return { error: "Önce haber seçin." };
  const needPublish = ["publish", "draft", "archive", "breaking_on", "breaking_off", "headline_on", "headline_off", "featured_on", "featured_off"];
  if (needPublish.includes(op) && !can(u, "article.publish")) return { error: "Bu işlem için yayın yetkisi gerekir." };
  const where = { id: { in: ids } };
  let n = 0;
  switch (op) {
    case "publish":
      n = (await db.article.updateMany({ where: { ...where, publishedAt: null }, data: { publishedAt: new Date() } })).count;
      n = (await db.article.updateMany({ where, data: { status: "PUBLISHED", publishedById: u.id, approvedById: u.id, approvedAt: new Date() } })).count;
      break;
    case "draft": n = (await db.article.updateMany({ where, data: { status: "DRAFT" } })).count; break;
    case "archive": n = (await db.article.updateMany({ where, data: { status: "ARCHIVED" } })).count; break;
    case "breaking_on": n = (await db.article.updateMany({ where, data: { isBreaking: true } })).count; break;
    case "breaking_off": n = (await db.article.updateMany({ where, data: { isBreaking: false } })).count; break;
    case "headline_on": n = (await db.article.updateMany({ where, data: { isHeadline: true } })).count; break;
    case "headline_off": n = (await db.article.updateMany({ where, data: { isHeadline: false } })).count; break;
    case "featured_on": n = (await db.article.updateMany({ where, data: { isFeatured: true } })).count; break;
    case "featured_off": n = (await db.article.updateMany({ where, data: { isFeatured: false } })).count; break;
    case "delete":
      if (!can(u, "article.delete")) return { error: "Silme yetkiniz yok." };
      n = (await db.article.deleteMany({ where })).count;
      break;
    case "category": {
      if (!can(u, "article.edit_all")) return { error: "Yetkiniz yok." };
      const categoryId = String(fd.get("categoryId") || "") || null;
      n = (await db.article.updateMany({ where, data: { categoryId } })).count;
      break;
    }
    default:
      return { error: "İşlem seçin." };
  }
  await audit(u.id, `article.bulk.${op}`, { entityType: "article", summary: `${n} haberde toplu işlem: ${op}`, details: { ids } });
  revalidatePath("/", "layout");
  return { ok: true, message: `${n} haber güncellendi.` };
}

export async function removeAllSampleDataAction(_: ActionState): Promise<ActionState> {
  const u = await requireUser();
  if (!can(u, "settings.manage")) return { error: "Yetkiniz yok." };
  const [a, v, g, us] = await db.$transaction([
    db.article.deleteMany({ where: { isSample: true } }),
    db.video.deleteMany({ where: { isSample: true } }),
    db.gallery.deleteMany({ where: { isSample: true } }),
    db.user.deleteMany({ where: { isSample: true } }),
  ]);
  await audit(u.id, "sample.delete", { summary: `Örnek veriler silindi: ${a.count} haber, ${v.count} video, ${g.count} galeri, ${us.count} kullanıcı` });
  revalidatePath("/", "layout");
  return { ok: true, message: `Örnek veriler silindi: ${a.count} haber, ${v.count} video, ${g.count} galeri, ${us.count} örnek kullanıcı.` };
}
