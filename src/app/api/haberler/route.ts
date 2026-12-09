import { NextResponse } from "next/server";
import { db } from "@/lib/db";

// Favoriler sayfası için: verilen kimliklere ait yayındaki haberler
export async function GET(req: Request) {
  const ids = (new URL(req.url).searchParams.get("ids") || "").split(",").filter((x) => /^[a-z0-9]{10,40}$/.test(x)).slice(0, 100);
  if (!ids.length) return NextResponse.json({ items: [] });
  const items = await db.article.findMany({ where: { id: { in: ids }, status: "PUBLISHED" }, select: { id: true, slug: true, title: true, coverImage: true, publishedAt: true } });
  items.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
  return NextResponse.json({ items });
}
