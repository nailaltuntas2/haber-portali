"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requirePermission, hashPassword, passwordPolicyError } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { uniqueSlug } from "@/lib/slug";
import { PERMISSIONS } from "@/lib/permissions";
import type { ActionState } from "@/components/admin/forms";

const s = (fd: FormData, k: string, max = 500) => {
  const v = String(fd.get(k) ?? "").trim();
  return v ? v.slice(0, max) : null;
};
const b = (fd: FormData, k: string) => fd.get(k) === "on";

export async function saveUserAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await requirePermission("user.manage");
  const id = s(fd, "id");
  const email = s(fd, "email", 200)?.toLowerCase();
  const name = s(fd, "name", 100);
  const roleId = s(fd, "roleId");
  if (!email || !name || !roleId) return { error: "Ad, e-posta ve rol zorunlu." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Geçerli bir e-posta girin." };
  const role = await db.role.findUnique({ where: { id: roleId } });
  if (!role) return { error: "Rol bulunamadı." };
  // Yalnızca süper yönetici, süper yönetici atayabilir
  if (role.permissions.includes("*") && !u.permissions.includes("*")) return { error: "Süper yönetici rolünü yalnızca süper yönetici atayabilir." };
  if (await db.user.findFirst({ where: { email, NOT: { id: id ?? "" } } })) return { error: "Bu e-posta başka bir kullanıcıda kayıtlı." };
  const password = String(fd.get("password") || "");
  if (!id || password) {
    const err = passwordPolicyError(password);
    if (err) return { error: err };
  }
  const existing = id ? await db.user.findUnique({ where: { id }, include: { role: true } }) : null;
  if (existing?.role.permissions.includes("*") && !u.permissions.includes("*")) return { error: "Süper yöneticiyi yalnızca süper yönetici düzenleyebilir." };
  if (existing && existing.id === u.id && !b(fd, "isActive")) return { error: "Kendi hesabınızı pasifleştiremezsiniz." };
  const socials = Object.fromEntries(["x", "instagram", "facebook", "linkedin", "youtube", "web"].map((k) => [k, String(fd.get(`social_${k}`) || "").trim()]));
  const data = {
    email, name, roleId, title: s(fd, "title", 120), bio: s(fd, "bio", 2000), avatarUrl: s(fd, "avatarUrl", 1000), socials,
    isActive: b(fd, "isActive"), showAsColumnist: b(fd, "showAsColumnist"), columnistOrder: Number(fd.get("columnistOrder") || 0),
    ...(password ? { passwordHash: await hashPassword(password), passwordChangedAt: new Date(), failedLogins: 0, lockedUntil: null } : {}),
    ...(b(fd, "reset2fa") ? { twoFactorEnabled: false, twoFactorSecret: null } : {}),
  };
  let saved;
  if (existing) {
    saved = await db.user.update({ where: { id: existing.id }, data });
    if (password || !data.isActive || existing.roleId !== roleId) await db.session.deleteMany({ where: { userId: existing.id } });
  } else {
    const slug = await uniqueSlug(name, async (x) => !!(await db.user.findUnique({ where: { slug: x } })));
    saved = await db.user.create({ data: { ...data, slug, passwordHash: await hashPassword(password), passwordChangedAt: new Date() } });
  }
  await audit(u.id, existing ? "user.update" : "user.create", { entityType: "user", entityId: saved.id, summary: `Kullanıcı ${existing ? "güncellendi" : "oluşturuldu"}: ${name} (${role.name})` });
  revalidatePath("/", "layout");
  if (!existing) redirect("/admin/kullanicilar?ok=1");
  return { ok: true, message: "Kullanıcı kaydedildi." };
}

export async function saveRoleAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await requirePermission("role.manage");
  const id = s(fd, "id");
  const name = s(fd, "name", 80);
  if (!name) return { error: "Rol adı zorunlu." };
  const perms = fd.getAll("perms").map(String).filter((p) => p in PERMISSIONS);
  const existing = id ? await db.role.findUnique({ where: { id } }) : null;
  if (existing?.permissions.includes("*")) return { error: "Süper yönetici rolü değiştirilemez." };
  const data = { name, description: s(fd, "description", 300), permissions: perms };
  if (existing) await db.role.update({ where: { id: existing.id }, data });
  else {
    const key = name.toLocaleUpperCase("tr").replace(/[^A-Z0-9]+/g, "_").slice(0, 40) + "_" + Date.now().toString(36).toUpperCase();
    await db.role.create({ data: { ...data, key } });
  }
  await audit(u.id, existing ? "role.update" : "role.create", { entityType: "role", entityId: existing?.id, summary: `Rol kaydedildi: ${name} (${perms.length} yetki)`, details: { perms } });
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Rol kaydedildi." };
}

export async function deleteRoleAction(fd: FormData) {
  const u = await requirePermission("role.manage");
  const id = String(fd.get("id"));
  const r = await db.role.findUnique({ where: { id }, include: { _count: { select: { users: true } } } });
  if (!r || r.isSystem || r._count.users > 0) redirect("/admin/roller?hata=silinemez");
  await db.role.delete({ where: { id } });
  await audit(u.id, "role.delete", { entityType: "role", summary: `Rol silindi: ${r.name}` });
  redirect("/admin/roller");
}

export async function deleteSubscriberAction(fd: FormData) {
  const u = await requirePermission("newsletter.manage");
  const sub = await db.newsletterSubscriber.delete({ where: { id: String(fd.get("id")) } });
  await audit(u.id, "newsletter.delete", { entityType: "newsletter", summary: `Abone silindi: ${sub.email.replace(/(.).+@/, "$1***@")}` });
  revalidatePath("/admin/bulten");
}

export async function terminateSessionsAction(fd: FormData) {
  const u = await requirePermission("user.manage");
  const id = String(fd.get("id"));
  await db.session.deleteMany({ where: { userId: id } });
  await audit(u.id, "user.sessions_revoked", { entityType: "user", entityId: id, summary: "Kullanıcının tüm oturumları kapatıldı" });
  revalidatePath(`/admin/kullanicilar/${id}`);
}
