import { db } from "@/lib/db";
import { clientIp, hashIp, userAgent } from "@/lib/request";
import { rateLimit } from "@/lib/rate-limit";

const BOT = /bot|crawl|spider|slurp|facebookexternalhit|preview|lighthouse|headless/i;

export async function POST(req: Request) {
  const ua = await userAgent();
  if (BOT.test(ua)) return new Response(null, { status: 204 });
  let body: { type?: string; id?: string } = {};
  try { body = await req.json(); } catch { /* boş */ }
  const ip = await clientIp();
  const visitor = hashIp(`${ip}|${ua}`);
  const day = new Date(new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Istanbul" }));
  await db.dailyVisitor.upsert({
    where: { day_visitorHash: { day, visitorHash: visitor } },
    update: { pageViews: { increment: 1 }, lastSeenAt: new Date() },
    create: { day, visitorHash: visitor },
  }).catch(() => {});
  if (body.id && typeof body.id === "string" && body.id.length < 40 && (await rateLimit(`view:${body.type}:${body.id}:${visitor}`, 1, 3600))) {
    const data = { viewCount: { increment: 1 } };
    if (body.type === "article") await db.article.updateMany({ where: { id: body.id, status: "PUBLISHED" }, data });
    else if (body.type === "video") await db.video.updateMany({ where: { id: body.id, status: "PUBLISHED" }, data });
    else if (body.type === "gallery") await db.gallery.updateMany({ where: { id: body.id, isPublished: true }, data });
  }
  return new Response(null, { status: 204 });
}
