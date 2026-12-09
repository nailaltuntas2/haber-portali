import { db } from "@/lib/db";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { Card, Field, Input, Textarea, Select, Checkbox } from "@/components/admin/ui";
import { ImageField, ImageListField } from "@/components/admin/media-fields";
import { saveGalleryAction } from "../../_actions/media";
import type { Prisma } from "@prisma/client";

export async function GalleryForm({ gallery }: { gallery?: Prisma.GalleryGetPayload<{ include: { images: true } }> | null }) {
  const [cats, articles] = await Promise.all([
    db.category.findMany({ orderBy: { order: "asc" }, select: { id: true, name: true } }),
    db.article.findMany({ where: { status: "PUBLISHED" }, orderBy: { publishedAt: "desc" }, take: 200, select: { id: true, title: true } }),
  ]);
  const g = gallery;
  return (
    <ActionForm action={saveGalleryAction} className="grid gap-6 xl:grid-cols-[1fr_320px]">
      {g && <input type="hidden" name="id" value={g.id} />}
      <Card>
        <div className="space-y-4">
          <Field label="Galeri başlığı"><Input name="title" defaultValue={g?.title} required /></Field>
          <Field label="Açıklama"><Textarea name="description" rows={3} defaultValue={g?.description ?? ""} /></Field>
          <ImageListField name="images" label="Fotoğraflar" defaultValue={g?.images.map((i) => ({ url: i.url, caption: i.caption, alt: i.alt })) ?? []} />
        </div>
      </Card>
      <div className="space-y-6">
        <Card title="Yayın">
          <div className="space-y-3">
            <Checkbox name="isPublished" label="Yayında" defaultChecked={g?.isPublished ?? true} />
            <SubmitButton>Kaydet</SubmitButton>
          </div>
        </Card>
        <Card title="Ayrıntılar">
          <div className="space-y-3">
            <ImageField name="coverImage" defaultValue={g?.coverImage} label="Kapak (boşsa ilk fotoğraf)" />
            <Field label="Kategori"><Select name="categoryId" defaultValue={g?.categoryId ?? ""}><option value="">—</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
            <Field label="İlişkili haber"><Select name="articleId" defaultValue={g?.articleId ?? ""}><option value="">—</option>{articles.map((a) => <option key={a.id} value={a.id}>{a.title.slice(0, 70)}</option>)}</Select></Field>
          </div>
        </Card>
      </div>
    </ActionForm>
  );
}
