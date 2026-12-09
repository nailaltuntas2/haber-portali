"use server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { createSession, destroySession, verifyPassword, getPendingSession, markTwoFactorDone, requireUser, hashPassword, passwordPolicyError } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";
import { audit } from "@/lib/audit";
import { generateSecret, generateURI, verify } from "otplib";
import QRCode from "qrcode";
import type { ActionState } from "@/components/admin/forms";
import { revalidatePath } from "next/cache";

const LOCK_MINUTES = 15;

export async function loginAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const email = String(fd.get("email") || "").trim().toLowerCase();
  const password = String(fd.get("password") || "");
  const ip = await clientIp();
  if (!(await rateLimit(`login:${ip}`, 10, 15 * 60))) return { error: "Çok fazla deneme yapıldı. 15 dakika sonra tekrar deneyin." };
  const user = await db.user.findUnique({ where: { email } });
  const generic = { error: "E-posta veya parola hatalı." };
  if (!user || !user.isActive) {
    await verifyPassword(password, "$2b$12$BbL8wk/7iygbjLZqjJHLM.bBbu..7VhBgDFNeG0OcZb4YykvzcGL."); // zamanlama saldırısına karşı
    return generic;
  }
  if (user.lockedUntil && user.lockedUntil > new Date()) return { error: "Hesap geçici olarak kilitlendi. Daha sonra tekrar deneyin." };
  if (!(await verifyPassword(password, user.passwordHash))) {
    const fails = user.failedLogins + 1;
    await db.user.update({ where: { id: user.id }, data: { failedLogins: fails, lockedUntil: fails >= 5 ? new Date(Date.now() + LOCK_MINUTES * 60000) : null } });
    await audit(user.id, "auth.login_failed", { summary: `Hatalı giriş denemesi (${fails})` });
    return generic;
  }
  await db.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() } });
  await createSession(user.id, !user.twoFactorEnabled);
  await audit(user.id, "auth.login", { summary: "Panele giriş" });
  redirect(user.twoFactorEnabled ? "/admin/giris/dogrulama" : "/admin");
}

export async function verifyTwoFactorAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await getPendingSession();
  if (!s) redirect("/admin/giris");
  if (!(await rateLimit(`2fa:${s.id}`, 6, 10 * 60))) return { error: "Çok fazla hatalı kod. Yeniden giriş yapın." };
  const token = String(fd.get("code") || "").replace(/\s/g, "");
  const ok = s.user.twoFactorSecret ? (await verify({ secret: s.user.twoFactorSecret, token })).valid : false;
  if (!ok) return { error: "Doğrulama kodu hatalı." };
  await markTwoFactorDone();
  redirect("/admin");
}

export async function logoutAction() {
  await destroySession();
  redirect("/admin/giris");
}

export async function changePasswordAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await requireUser();
  const current = String(fd.get("current") || "");
  const next = String(fd.get("next") || "");
  if (next !== String(fd.get("confirm") || "")) return { error: "Yeni parolalar eşleşmiyor." };
  const policy = passwordPolicyError(next);
  if (policy) return { error: policy };
  if (!(await verifyPassword(current, u.passwordHash))) return { error: "Mevcut parola hatalı." };
  await db.user.update({ where: { id: u.id }, data: { passwordHash: await hashPassword(next), passwordChangedAt: new Date() } });
  await audit(u.id, "auth.password_change", { entityType: "user", entityId: u.id });
  return { ok: true, message: "Parolanız değiştirildi." };
}

export async function startTwoFactorSetup(): Promise<{ secret: string; qr: string }> {
  const u = await requireUser();
  const secret = generateSecret();
  await db.user.update({ where: { id: u.id }, data: { twoFactorSecret: secret, twoFactorEnabled: false } });
  const uri = generateURI({ secret, label: u.email, issuer: "Haber Portalı Yönetim" });
  return { secret, qr: await QRCode.toDataURL(uri) };
}

export async function confirmTwoFactorAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await requireUser();
  const fresh = await db.user.findUniqueOrThrow({ where: { id: u.id } });
  if (!fresh.twoFactorSecret) return { error: "Önce kurulum başlatın." };
  const ok = (await verify({ secret: fresh.twoFactorSecret, token: String(fd.get("code") || "").replace(/\s/g, "") })).valid;
  if (!ok) return { error: "Kod hatalı. Uygulamadaki güncel kodu girin." };
  await db.user.update({ where: { id: u.id }, data: { twoFactorEnabled: true } });
  await markTwoFactorDone();
  await audit(u.id, "auth.2fa_enabled", { entityType: "user", entityId: u.id });
  revalidatePath("/admin/profil");
  return { ok: true, message: "İki aşamalı doğrulama etkinleştirildi." };
}

export async function disableTwoFactorAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await requireUser();
  if (!(await verifyPassword(String(fd.get("password") || ""), u.passwordHash))) return { error: "Parola hatalı." };
  await db.user.update({ where: { id: u.id }, data: { twoFactorEnabled: false, twoFactorSecret: null } });
  await audit(u.id, "auth.2fa_disabled", { entityType: "user", entityId: u.id });
  revalidatePath("/admin/profil");
  return { ok: true, message: "İki aşamalı doğrulama kapatıldı." };
}

export async function updateProfileAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await requireUser();
  const socials = Object.fromEntries(["x", "instagram", "facebook", "linkedin", "youtube", "web"].map((k) => [k, String(fd.get(`social_${k}`) || "").trim()]));
  await db.user.update({
    where: { id: u.id },
    data: {
      name: String(fd.get("name") || u.name).trim().slice(0, 100) || u.name,
      title: String(fd.get("title") || "").trim() || null,
      bio: String(fd.get("bio") || "").trim().slice(0, 2000) || null,
      avatarUrl: String(fd.get("avatarUrl") || "").trim() || null,
      socials,
    },
  });
  revalidatePath("/", "layout");
  return { ok: true, message: "Profil güncellendi." };
}
