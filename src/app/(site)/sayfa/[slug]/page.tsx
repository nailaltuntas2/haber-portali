import { notFound } from "next/navigation";
import { db } from "@/lib/db";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const p = await db.page.findFirst({ where: { slug: (await params).slug, isActive: true } });
  return p ? { title: p.title, description: p.seoDescription ?? undefined, alternates: { canonical: `/sayfa/${p.slug}` } } : { title: "Bulunamadı" };
}
export default async function StaticPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = await db.page.findFirst({ where: { slug: (await params).slug, isActive: true } });
  if (!p) notFound();
  return (
    <article className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="mb-6 font-site-heading text-3xl font-black">{p.title}</h1>
      <div className="prose-article" dangerouslySetInnerHTML={{ __html: p.content }} />
    </article>
  );
}
