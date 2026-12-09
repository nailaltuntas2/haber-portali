import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import { cache } from "react";
import { db } from "./db";
import { hasPermission, type Permission } from "./permissions";
import { clientIp, userAgent } from "./request";

export const SESSION_COOKIE = "hp_session";
const SESSION_HOURS = 12;

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 12);
}
export async function verifyPassword(pw: string, hash: string) {
  return bcrypt.compare(pw, hash);
}

/** Güçlü parola politikası. Hata mesajı döner, uygunsa null. */
export function passwordPolicyError(pw: string): string | null {
  if (pw.length < 10) return "Parola en az 10 karakter olmalı.";
  if (!/[a-zçğıöşü]/.test(pw)) return "Parola en az bir küçük harf içermeli.";
  if (!/[A-ZÇĞİÖŞÜ]/.test(pw)) return "Parola en az bir büyük harf içermeli.";
  if (!/\d/.test(pw)) return "Parola en az bir rakam içermeli.";
  if (!/[^\p{L}\d]/u.test(pw)) return "Parola en az bir sembol içermeli.";
  return null;
}

export async function createSession(userId: string, twoFactorDone: boolean) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_HOURS * 3600 * 1000);
  await db.session.create({
    data: { tokenHash: sha256(token), userId, twoFactorDone, expiresAt, ip: await clientIp(), userAgent: await userAgent() },
  });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const c = await cookies();
  const token = c.get(SESSION_COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { tokenHash: sha256(token) } });
  c.delete(SESSION_COOKIE);
}

const loadSession = cache(async () => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({
    where: { tokenHash: sha256(token) },
    include: { user: { include: { role: true } } },
  });
  if (!session || session.expiresAt < new Date() || !session.user.isActive) return null;
  // Kayan oturum: 5 dakikada bir son görülme güncellenir
  if (Date.now() - session.lastSeenAt.getTime() > 5 * 60 * 1000) {
    await db.session.update({ where: { id: session.id }, data: { lastSeenAt: new Date() } }).catch(() => {});
  }
  return session;
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof loadSession>>>["user"] & { permissions: string[] };

/** Oturum (2FA tamamlanmamış olabilir) */
export async function getPendingSession() {
  return loadSession();
}

/** Tam doğrulanmış kullanıcı ya da null */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const s = await loadSession();
  if (!s) return null;
  if (s.user.twoFactorEnabled && !s.twoFactorDone) return null;
  return { ...s.user, permissions: s.user.role.permissions };
});

export async function requireUser(): Promise<CurrentUser> {
  const u = await getCurrentUser();
  if (!u) {
    const s = await loadSession();
    redirect(s ? "/admin/giris/dogrulama" : "/admin/giris");
  }
  return u;
}

export async function requirePermission(...perms: Permission[]): Promise<CurrentUser> {
  const u = await requireUser();
  if (!perms.some((p) => hasPermission(u.permissions, p))) redirect("/admin?yetki=yok");
  return u;
}

export function can(u: Pick<CurrentUser, "permissions"> | null, p: Permission) {
  return !!u && hasPermission(u.permissions, p);
}

export async function markTwoFactorDone() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (token) await db.session.update({ where: { tokenHash: sha256(token) }, data: { twoFactorDone: true } });
}
