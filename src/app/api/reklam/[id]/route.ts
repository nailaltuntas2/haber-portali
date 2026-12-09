import { db } from "@/lib/db";

// Reklam tıklaması sayılır ve reklam veren adrese yönlendirilir
export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const ad = await db.adSlot.findUnique({ where: { id }, select: { linkUrl: true } });
  if (!ad?.linkUrl || !/^https?:\/\//.test(ad.linkUrl)) return new Response("Bulunamadı", { status: 404 });
  await db.adSlot.update({ where: { id }, data: { clicks: { increment: 1 } } });
  return Response.redirect(ad.linkUrl, 302);
}
