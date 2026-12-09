import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { cardSelect } from "@/lib/content";
import { ListLayout } from "@/components/site/list-page";

const PER = 20;
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const t = await db.tag.findUnique({ where: { slug: decodeURIComponent((await params).slug) } });
  return t ? { title: `${t.name} haberleri`, alternates: { canonical: `/etiket/${t.slug}` } } : { title: "Bulunamadı" };
}
export default async function TagPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ sayfa?: string }> }) {
  const tag = await db.tag.findUnique({ where: { slug: decodeURIComponent((await params).slug) } });
  if (!tag) notFound();
  const page = Math.max(1, Number((await searchParams).sayfa) || 1);
  const items = await db.article.findMany({ where: { status: "PUBLISHED", publishedAt: { lte: new Date() }, tags: { some: { tagId: tag.id } } }, orderBy: { publishedAt: "desc" }, skip: (page - 1) * PER, take: PER + 1, select: cardSelect });
  return <ListLayout title={`#${tag.name}`} items={items.slice(0, PER)} page={page} hasNext={items.length > PER} base={`/etiket/${tag.slug}`} featureFirst={false} />;
}
