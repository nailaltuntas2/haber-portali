import { db } from "@/lib/db";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { Card, Field, Input, Textarea, Select, Checkbox } from "@/components/admin/ui";
import { VideoSourceField } from "@/components/admin/video-source-field";
import { saveVideoAction } from "../../_actions/media";
import { toLocalInput } from "@/lib/format";
import type { Video } from "@prisma/client";

export async function VideoForm({ video }: { video?: Video | null }) {
  const [cats, articles] = await Promise.all([
    db.category.findMany({ orderBy: { order: "asc" }, select: { id: true, name: true, parentId: true } }),
    db.article.findMany({ where: { status: { in: ["PUBLISHED", "SCHEDULED"] } }, orderBy: { publishedAt: "desc" }, take: 200, select: { id: true, title: true } }),
  ]);
  const v = video;
  return (
    <ActionForm action={saveVideoAction} className="grid gap-6 xl:grid-cols-[1fr_320px]">
      {v && <input type="hidden" name="id" value={v.id} />}
      <div className="space-y-6">
        <Card>
          <div className="space-y-4">
            <Field label="Video başlığı"><Input name="title" defaultValue={v?.title} required /></Field>
            <VideoSourceField defaultUrl={v?.sourceUrl} defaultThumb={v?.thumbnail ?? ""} defaultLicense={v?.licenseNote ?? ""} />
            <Field label="Video açıklaması"><Textarea name="description" rows={5} defaultValue={v?.description ?? ""} /></Field>
          </div>
        </Card>
      </div>
      <div className="space-y-6">
        <Card title="Yayın">
          <div className="space-y-3">
            <Field label="Durum">
              <Select name="status" defaultValue={v?.status ?? "PUBLISHED"}>
                <option value="PUBLISHED">Yayında</option><option value="DRAFT">Taslak</option><option value="UNPUBLISHED">Yayından kaldırıldı</option><option value="PENDING">Onay bekliyor</option>
              </Select>
            </Field>
            <Field label="Yayın tarihi"><Input type="datetime-local" name="publishedAt" defaultValue={toLocalInput(v?.publishedAt)} /></Field>
            <Checkbox name="isFeatured" label="Öne çıkan video" defaultChecked={v?.isFeatured} />
            <SubmitButton>Kaydet</SubmitButton>
          </div>
        </Card>
        <Card title="Sınıflandırma">
          <div className="space-y-3">
            <Field label="Video kategorisi">
              <Select name="categoryId" defaultValue={v?.categoryId ?? ""}><option value="">—</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.parentId ? "— " : ""}{c.name}</option>)}</Select>
            </Field>
            <Field label="İlişkili haber">
              <Select name="articleId" defaultValue={v?.articleId ?? ""}><option value="">—</option>{articles.map((a) => <option key={a.id} value={a.id}>{a.title.slice(0, 70)}</option>)}</Select>
            </Field>
            <Field label="Süre" hint="ör. 3:45"><Input name="duration" defaultValue={v?.duration ?? ""} /></Field>
          </div>
        </Card>
        {v && (
          <Card title="Performans">
            <p className="text-sm">İzlenme: <b>{v.viewCount.toLocaleString("tr-TR")}</b></p>
            {v.submitterName && <p className="mt-2 text-sm">Okuyucu gönderimi: {v.submitterName} {v.submitterEmail && `(${v.submitterEmail})`}</p>}
          </Card>
        )}
      </div>
    </ActionForm>
  );
}
