import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser, can } from "@/lib/auth";
import { PageHeader, btnCls } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/forms";
import { ArticleForm } from "../article-form";
import { deleteArticleAction } from "../../../_actions/articles";

export const metadata = { title: "Haber düzenle" };

export default async function EditArticle({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ kaydedildi?: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const article = await db.article.findUnique({
    where: { id },
    include: { tags: { include: { tag: true } }, images: { orderBy: { order: "asc" } }, createdBy: true, updatedBy: true, approvedBy: true, publishedBy: true },
  });
  if (!article) notFound();
  const mine = article.createdById === user.id || article.authorId === user.id;
  if (!can(user, "article.edit_all") && !mine) return <p>Bu haberi görüntüleme yetkiniz yok.</p>;
  return (
    <div>
      <PageHeader title="Haberi düzenle" actions={
        <>
          <Link href={article.status === "PUBLISHED" ? `/haber/${article.slug}` : `/haber/${article.slug}?onizleme=1`} target="_blank" className={btnCls("secondary")}>
            {article.status === "PUBLISHED" ? "Sitede görüntüle ↗" : "Önizle ↗"}
          </Link>
          {(can(user, "article.delete") || (mine && article.status !== "PUBLISHED")) && (
            <form action={deleteArticleAction}><input type="hidden" name="id" value={article.id} /><SubmitButton variant="danger" confirm="Haber kalıcı olarak silinsin mi?">Sil</SubmitButton></form>
          )}
        </>
      } />
      {sp.kaydedildi && <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">Haber kaydedildi.</p>}
      <ArticleForm user={user} article={article} />
    </div>
  );
}
