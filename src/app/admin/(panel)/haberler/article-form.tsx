import { db } from "@/lib/db";
import { can, type CurrentUser } from "@/lib/auth";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { Card, Field, Input, Textarea, Select, Checkbox, StatusBadge } from "@/components/admin/ui";
import { RichEditor } from "@/components/admin/rich-editor";
import { ImageField, ImageListField } from "@/components/admin/media-fields";
import { SeoPreview } from "@/components/admin/seo-preview";
import { saveArticleAction } from "../../_actions/articles";
import { toLocalInput, formatDate } from "@/lib/format";
import type { Prisma } from "@prisma/client";

type Full = Prisma.ArticleGetPayload<{ include: { tags: { include: { tag: true } }; images: true; createdBy: true; updatedBy: true; approvedBy: true; publishedBy: true } }>;

export async function ArticleForm({ user, article }: { user: CurrentUser; article?: Full | null }) {
  const [cats, authors] = await Promise.all([
    db.category.findMany({ orderBy: [{ order: "asc" }], select: { id: true, name: true, parentId: true } }),
    db.user.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true, role: { select: { name: true } } } }),
  ]);
  const parents = cats.filter((c) => !c.parentId);
  const children = cats.filter((c) => c.parentId);
  const a = article;
  const onlyColumnist = !can(user, "article.create") && can(user, "column.write");
  const canPublish = can(user, "article.publish");
  const canFlags = canPublish || can(user, "headline.manage");
  const canChooseAuthor = can(user, "article.edit_all") || can(user, "user.manage");

  return (
    <ActionForm action={saveArticleAction} className="grid gap-6 xl:grid-cols-[1fr_340px]">
      {a && <input type="hidden" name="id" value={a.id} />}
      <div className="min-w-0 space-y-6">
        <Card>
          <div className="space-y-4">
            <Field label="Haber başlığı"><Input name="title" defaultValue={a?.title} required maxLength={250} className="text-lg font-semibold" /></Field>
            <Field label="Kısa açıklama (spot)" hint="Listelerde ve paylaşımlarda görünür."><Textarea name="summary" defaultValue={a?.summary ?? ""} rows={2} maxLength={600} /></Field>
            <div>
              <span className="mb-1 block text-sm font-medium text-slate-700">Haber metni</span>
              <RichEditor name="content" defaultValue={a?.content ?? ""} />
            </div>
          </div>
        </Card>
        <Card title="Görseller">
          <div className="space-y-6">
            <ImageField name="coverImage" altName="coverAlt" defaultValue={a?.coverImage} defaultAlt={a?.coverAlt} label="Ana fotoğraf" />
            <ImageListField name="images" label="Ek fotoğraflar" defaultValue={a?.images.map((i) => ({ url: i.url, caption: i.caption, alt: i.alt })) ?? []} />
          </div>
        </Card>
        <Card title="Video">
          <Field label="Video bağlantısı" hint="YouTube, Vimeo, Dailymotion, Facebook, Instagram, TikTok bağlantısı veya iframe kodu. Haberin üstünde gösterilir.">
            <Input name="videoUrl" defaultValue={a?.videoUrl ?? ""} placeholder="https://www.youtube.com/watch?v=…" />
          </Field>
        </Card>
        <Card title="SEO ve sosyal medya">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Adres (slug)" hint="Boş bırakılırsa başlıktan üretilir."><Input name="slug" defaultValue={a?.slug ?? ""} /></Field>
            <Field label="SEO başlığı" hint="Önerilen: 60 karakter"><Input name="seoTitle" defaultValue={a?.seoTitle ?? ""} maxLength={200} /></Field>
            <Field label="SEO açıklaması" hint="Önerilen: 150-160 karakter. Boşsa spot kullanılır." className="md:col-span-2"><Textarea name="seoDescription" defaultValue={a?.seoDescription ?? ""} rows={2} maxLength={320} /></Field>
            <Field label="SEO anahtar kelimeleri" hint="Virgülle ayırın" className="md:col-span-2"><Input name="seoKeywords" defaultValue={a?.seoKeywords ?? ""} /></Field>
            <Field label="Sosyal medya başlığı"><Input name="socialTitle" defaultValue={a?.socialTitle ?? ""} /></Field>
            <Field label="Sosyal medya açıklaması"><Input name="socialDescription" defaultValue={a?.socialDescription ?? ""} /></Field>
            <div className="md:col-span-2"><ImageField name="socialImage" defaultValue={a?.socialImage} label="Sosyal medya görseli (boşsa ana fotoğraf)" /></div>
          </div>
          {a && <SeoPreview title={a.seoTitle || a.title} description={a.seoDescription || a.summary || ""} url={`/haber/${a.slug}`} />}
        </Card>
      </div>

      <div className="space-y-6">
        <Card title="Yayın">
          <div className="space-y-3 text-sm">
            {a && <div className="flex items-center justify-between"><span>Durum</span><StatusBadge status={a.status} /></div>}
            <Field label="Yayın tarihi" hint="İleri tarih seçerseniz haber planlanır ve o saatte otomatik yayına girer (İstanbul saati).">
              <Input type="datetime-local" name="publishedAt" defaultValue={toLocalInput(a?.publishedAt)} />
            </Field>
            {a?.contentUpdatedAt && <p className="text-xs text-slate-500">Son güncelleme: {formatDate(a.contentUpdatedAt)}</p>}
            <div className="flex flex-wrap gap-2 pt-2">
              {a && a.status !== "DRAFT" && <SubmitButton name="intent" value="save" variant="secondary">Kaydet</SubmitButton>}
              <SubmitButton name="intent" value="draft" variant="secondary">Taslak olarak kaydet</SubmitButton>
              {canPublish ? (
                <SubmitButton name="intent" value="publish">{a?.status === "PUBLISHED" ? "Güncelle" : "Yayınla / Planla"}</SubmitButton>
              ) : (
                <SubmitButton name="intent" value="review">Onaya gönder</SubmitButton>
              )}
            </div>
            {canPublish && a && a.status === "PUBLISHED" && (
              <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                <SubmitButton name="intent" value="unpublish" variant="ghost" size="sm" confirm="Haber yayından kaldırılsın mı?">Yayından kaldır</SubmitButton>
                <SubmitButton name="intent" value="archive" variant="ghost" size="sm">Arşivle</SubmitButton>
              </div>
            )}
          </div>
        </Card>
        <Card title="Sınıflandırma">
          <div className="space-y-3">
            {!onlyColumnist && (
              <Field label="İçerik türü">
                <Select name="type" defaultValue={a?.type ?? "NEWS"}>
                  <option value="NEWS">Haber</option><option value="COLUMN">Köşe yazısı</option>
                  <option value="INTERVIEW">Röportaj</option><option value="SPECIAL_FILE">Özel dosya</option>
                </Select>
              </Field>
            )}
            <Field label="Kategori">
              <Select name="categoryId" defaultValue={a?.categoryId ?? ""}>
                <option value="">Seçin…</option>
                {parents.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </Field>
            <Field label="Alt kategori">
              <Select name="subcategoryId" defaultValue={a?.subcategoryId ?? ""}>
                <option value="">Yok</option>
                {parents.map((p) => {
                  const kids = children.filter((c) => c.parentId === p.id);
                  return kids.length ? <optgroup key={p.id} label={p.name}>{kids.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup> : null;
                })}
              </Select>
            </Field>
            <Field label="Etiketler" hint="Virgülle ayırın"><Input name="tags" defaultValue={a?.tags.map((t) => t.tag.name).join(", ") ?? ""} /></Field>
            {canChooseAuthor && (
              <Field label="Yazar">
                <Select name="authorId" defaultValue={a?.authorId ?? user.id}>
                  {authors.map((x) => <option key={x.id} value={x.id}>{x.name} ({x.role.name})</option>)}
                </Select>
              </Field>
            )}
            <Field label="Kaynak"><Input name="source" defaultValue={a?.source ?? ""} placeholder="Haber Merkezi, AA, DHA…" /></Field>
          </div>
        </Card>
        <Card title="Seçenekler">
          <div className="space-y-2">
            {canFlags && (
              <>
                <Checkbox name="isHeadline" label="Manşette göster" defaultChecked={a?.isHeadline} />
                <Checkbox name="isBreaking" label="Son dakika" defaultChecked={a?.isBreaking} />
                <Checkbox name="isFeatured" label="Öne çıkan haber" defaultChecked={a?.isFeatured} />
                <Checkbox name="isSpecial" label="Özel haber" defaultChecked={a?.isSpecial} />
                <Checkbox name="isSponsored" label="Sponsorlu içerik (okuyucuya belirtilir)" defaultChecked={a?.isSponsored} />
              </>
            )}
            <Checkbox name="allowComments" label="Yorumlara açık" defaultChecked={a?.allowComments ?? true} />
            <Checkbox name="aiAssisted" label="Yapay zekâ ile üretildi / düzenlendi" hint="İşaretliyse editör onayı olmadan yayınlanamaz." defaultChecked={a?.aiAssisted} />
          </div>
        </Card>
        {canFlags && (
          <Card title="Manşet görünümü">
            <div className="space-y-3">
              <Field label="Manşet başlığı (isteğe bağlı)"><Input name="headlineTitle" defaultValue={a?.headlineTitle ?? ""} /></Field>
              <ImageField name="headlineImage" defaultValue={a?.headlineImage} label="Manşet görseli (boşsa ana fotoğraf)" />
            </div>
          </Card>
        )}
        {a && (
          <Card title="Kayıt geçmişi">
            <dl className="space-y-1 text-xs text-slate-600">
              <div className="flex justify-between"><dt>Oluşturan</dt><dd>{a.createdBy?.name ?? "—"} · {formatDate(a.createdAt)}</dd></div>
              <div className="flex justify-between"><dt>Son düzenleyen</dt><dd>{a.updatedBy?.name ?? "—"} · {formatDate(a.updatedAt)}</dd></div>
              <div className="flex justify-between"><dt>Onaylayan</dt><dd>{a.approvedBy?.name ?? "—"}</dd></div>
              <div className="flex justify-between"><dt>Yayınlayan</dt><dd>{a.publishedBy?.name ?? "—"}</dd></div>
              <div className="flex justify-between"><dt>Okunma</dt><dd>{a.viewCount.toLocaleString("tr-TR")}</dd></div>
            </dl>
          </Card>
        )}
      </div>
    </ActionForm>
  );
}
