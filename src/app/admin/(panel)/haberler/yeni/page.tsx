import { requirePermission } from "@/lib/auth";
import { PageHeader } from "@/components/admin/ui";
import { ArticleForm } from "../article-form";

export const metadata = { title: "Yeni haber" };

export default async function NewArticle() {
  const user = await requirePermission("article.create", "column.write");
  return (
    <div>
      <PageHeader title="Yeni haber" />
      <ArticleForm user={user} />
    </div>
  );
}
