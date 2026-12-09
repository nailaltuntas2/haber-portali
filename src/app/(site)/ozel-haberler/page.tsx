import { db } from "@/lib/db";
import { cardSelect } from "@/lib/content";
import { ListLayout } from "@/components/site/list-page";

export const metadata = { title: "Özel Haberler, Dosyalar ve Röportajlar", alternates: { canonical: "/ozel-haberler" } };
const PER = 20;
export default async function SpecialPage({ searchParams }: { searchParams: Promise<{ sayfa?: string }> }) {
  const page = Math.max(1, Number((await searchParams).sayfa) || 1);
  const items = await db.article.findMany({
    where: { status: "PUBLISHED", publishedAt: { lte: new Date() }, OR: [{ isSpecial: true }, { type: { in: ["SPECIAL_FILE", "INTERVIEW"] } }] },
    orderBy: { publishedAt: "desc" }, skip: (page - 1) * PER, take: PER + 1, select: cardSelect,
  });
  return <ListLayout title="Özel Haberler" description="Özel dosyalar, röportajlar ve araştırma haberleri." items={items.slice(0, PER)} page={page} hasNext={items.length > PER} base="/ozel-haberler" />;
}
