import { getCurrentUser, can } from "@/lib/auth";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";

export async function GET() {
  const u = await getCurrentUser();
  if (!u || !can(u, "newsletter.manage")) return new Response("Yetkiniz yok", { status: 403 });
  const subs = await db.newsletterSubscriber.findMany({ where: { unsubscribed: false }, orderBy: { createdAt: "asc" } });
  const csv = "email,kayit_tarihi\n" + subs.map((s) => `${s.email},${s.createdAt.toISOString()}`).join("\n");
  await audit(u.id, "newsletter.export", { summary: `${subs.length} abone dışa aktarıldı` });
  return new Response("﻿" + csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="bulten-aboneleri.csv"' } });
}
