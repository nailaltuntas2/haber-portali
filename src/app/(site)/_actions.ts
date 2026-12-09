"use server";
import { randomBytes } from "crypto";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp, hashIp } from "@/lib/request";
import { parseVideoUrl } from "@/lib/video";
import { uniqueSlug } from "@/lib/slug";

export type PublicState = { ok?: boolean; error?: string; message?: string } | null;

// Temel hakaret / spam listesi; yönetim panelinden ek kelimeler girilebilir.
const BASE_BANNED = ["casino", "bahis sitesi", "viagra", "porno"];
const norm = (t: string) => t.toLocaleLowerCase("tr").normalize("NFKD").replace(/[̀-ͯ]/g, "");

export async function postCommentAction(_: PublicState, fd: FormData): Promise<PublicState> {
  const s = await getSettings();
  if (!s.comments.enabled) return { error: "Yorumlar şu an kapalı." };
  if (String(fd.get("website") || "")) return { ok: true, message: "Yorumunuz alındı." }; // bal küpü (bot)
  const ip = await clientIp();
  if (!(await rateLimit(`comment:${ip}`, 5, 600))) return { error: "Çok sık yorum gönderdiniz. Lütfen biraz bekleyin." };
  const articleId = String(fd.get("articleId") || "");
  const name = String(fd.get("name") || "").trim().slice(0, 60);
  const email = String(fd.get("email") || "").trim().slice(0, 120);
  const content = String(fd.get("content") || "").trim();
  if (fd.get("consent") !== "on") return { error: "Devam etmek için aydınlatma metnini onaylayın." };
  if (!name) return { error: "Adınızı girin." };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Geçerli bir e-posta girin." };
  if (content.length < s.comments.minLength) return { error: "Yorumunuz çok kısa." };
  if (content.length > s.comments.maxLength) return { error: `Yorum en fazla ${s.comments.maxLength} karakter olabilir.` };
  const article = await db.article.findFirst({ where: { id: articleId, status: "PUBLISHED", allowComments: true }, select: { id: true, slug: true } });
  if (!article) return { error: "Bu habere yorum yapılamıyor." };

  const banned = [...BASE_BANNED, ...s.comments.bannedWords.split(",").map((w) => w.trim()).filter(Boolean)].map(norm);
  const text = norm(`${name} ${content}`);
  const hit = banned.find((w) => w && text.includes(w));
  const links = (content.match(/https?:\/\/|www\./gi) || []).length;
  let status: "PENDING" | "APPROVED" | "REJECTED" | "SPAM" = s.comments.requireApproval ? "PENDING" : "APPROVED";
  let flagReason: string | null = null;
  if (hit) { status = "REJECTED"; flagReason = `Yasaklı ifade: ${hit}`; }
  else if (links > s.comments.maxLinks) { status = "SPAM"; flagReason = `Çok fazla bağlantı (${links})`; }
  else if (/(.)\1{9,}/.test(content) || content === content.toLocaleUpperCase("tr") && content.length > 40) { status = "PENDING"; flagReason = "Şüpheli biçim"; }

  await db.comment.create({ data: { articleId, name, email: email || null, content, status, flagReason, ipHash: hashIp(ip), parentId: String(fd.get("parentId") || "") || null } });
  if (status === "APPROVED") revalidatePath(`/haber/${article.slug}`);
  if (status === "REJECTED") return { error: "Yorumunuz topluluk kurallarına uymadığı için yayınlanamadı." };
  return { ok: true, message: status === "APPROVED" ? "Yorumunuz yayınlandı." : "Yorumunuz alındı, editör onayından sonra yayınlanacak." };
}

export async function subscribeAction(_: PublicState, fd: FormData): Promise<PublicState> {
  const s = await getSettings();
  if (String(fd.get("website") || "")) return { ok: true, message: "Teşekkürler." };
  const ip = await clientIp();
  if (!(await rateLimit(`subscribe:${ip}`, 5, 3600))) return { error: "Çok fazla deneme. Daha sonra tekrar deneyin." };
  const email = String(fd.get("email") || "").trim().toLowerCase().slice(0, 200);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Geçerli bir e-posta adresi girin." };
  if (fd.get("consent") !== "on") return { error: "Abonelik için açık rıza onayı gereklidir." };
  await db.newsletterSubscriber.upsert({
    where: { email },
    update: { unsubscribed: false, consentText: s.newsletter.consentText },
    create: { email, token: randomBytes(24).toString("base64url"), consentText: s.newsletter.consentText, confirmed: true, confirmedAt: new Date() },
  });
  return { ok: true, message: "Bültenimize abone oldunuz. Teşekkürler!" };
}

export async function submitVideoAction(_: PublicState, fd: FormData): Promise<PublicState> {
  if (String(fd.get("website") || "")) return { ok: true, message: "Teşekkürler." };
  const ip = await clientIp();
  if (!(await rateLimit(`video-submit:${ip}`, 5, 3600))) return { error: "Çok fazla gönderim yaptınız. Daha sonra tekrar deneyin." };
  const url = String(fd.get("url") || "").trim().slice(0, 1000);
  const title = String(fd.get("title") || "").trim().slice(0, 200);
  const name = String(fd.get("name") || "").trim().slice(0, 80);
  const email = String(fd.get("email") || "").trim().slice(0, 120);
  if (!title || !name) return { error: "Ad ve video başlığı zorunlu." };
  if (fd.get("rights") !== "on") return { error: "Videonun paylaşım hakkına sahip olduğunuzu onaylamalısınız." };
  const p = parseVideoUrl(url);
  if (!p || p.provider === "UPLOAD" || p.provider === "IFRAME") return { error: "Lütfen YouTube, Vimeo, Dailymotion, Facebook, Instagram veya TikTok bağlantısı girin." };
  const slug = await uniqueSlug(title, async (x) => !!(await db.video.findUnique({ where: { slug: x } })));
  await db.video.create({
    data: { title, slug, description: String(fd.get("description") || "").slice(0, 2000) || null, sourceUrl: p.sourceUrl, provider: p.provider, providerVideoId: p.providerVideoId, embedUrl: p.embedUrl, thumbnail: p.thumbnail, status: "PENDING", submitterName: name, submitterEmail: email || null },
  });
  return { ok: true, message: "Videonuz alındı. Editörlerimiz inceledikten sonra yayınlanabilir." };
}
