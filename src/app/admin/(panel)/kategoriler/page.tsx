import Link from "next/link";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { PageHeader, Card, Field, Input, Textarea, Select, Checkbox, Table, Badge, btnCls } from "@/components/admin/ui";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { ImageField } from "@/components/admin/media-fields";
import { MoveButtons } from "@/components/admin/move-buttons";
import { saveCategoryAction, deleteCategoryAction } from "../../_actions/structure";

export const metadata = { title: "Kategoriler" };

export default async function CategoriesPage({ searchParams }: { searchParams: Promise<{ duzenle?: string; ok?: string }> }) {
  await requirePermission("category.manage");
  const sp = await searchParams;
  const all = await db.category.findMany({ orderBy: { order: "asc" }, include: { _count: { select: { articles: true } } } });
  const parents = all.filter((c) => !c.parentId);
  const editing = sp.duzenle ? all.find((c) => c.id === sp.duzenle) : null;
  const rows = parents.flatMap((p) => [p, ...all.filter((c) => c.parentId === p.id)]);

  return (
    <div>
      <PageHeader title="Kategoriler" description="Kategori ve alt kategorileri oluşturun, sıralayın, SEO ayarlarını düzenleyin." />
      {sp.ok && <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">Kaydedildi.</p>}
      <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
        <Table head={["Sıra", "Kategori", "Adres", "Haber", "Durum", ""]} empty={!rows.length}>
          {rows.map((c) => (
            <tr key={c.id} className="hover:bg-slate-50">
              <td className="px-3 py-2"><MoveButtons model="category" id={c.id} /></td>
              <td className="px-3 py-2">
                <span className={c.parentId ? "pl-5 text-slate-600" : "font-semibold"}>
                  {c.parentId && "↳ "}<span className="mr-1 inline-block h-2.5 w-2.5 rounded-full" style={{ background: c.color || "#94a3b8" }} />{c.name}
                </span>
              </td>
              <td className="px-3 py-2 text-slate-500">/{c.slug}</td>
              <td className="px-3 py-2">{c._count.articles}</td>
              <td className="px-3 py-2">{c.isActive ? <Badge color="green">Aktif</Badge> : <Badge>Pasif</Badge>}</td>
              <td className="px-3 py-2 text-right"><Link className={btnCls("secondary", "sm")} href={`/admin/kategoriler?duzenle=${c.id}`}>Düzenle</Link></td>
            </tr>
          ))}
        </Table>
        <Card title={editing ? `Düzenle: ${editing.name}` : "Yeni kategori"} actions={editing && <Link href="/admin/kategoriler" className="text-sm text-blue-700">Yeni ekle</Link>}>
          <ActionForm key={editing?.id ?? "new"} action={saveCategoryAction} className="space-y-3" resetOnSuccess={!editing}>
            {editing && <input type="hidden" name="id" value={editing.id} />}
            <Field label="Kategori adı"><Input name="name" defaultValue={editing?.name} required /></Field>
            <Field label="Adres (slug)" hint="Boşsa addan üretilir"><Input name="slug" defaultValue={editing?.slug} /></Field>
            <Field label="Üst kategori">
              <Select name="parentId" defaultValue={editing?.parentId ?? ""}>
                <option value="">Yok (ana kategori)</option>
                {parents.filter((p) => p.id !== editing?.id).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
            </Field>
            <Field label="Renk"><Input name="color" type="color" defaultValue={editing?.color || "#0f3d7a"} className="h-10 !p-1" /></Field>
            <Field label="Açıklama"><Textarea name="description" rows={2} defaultValue={editing?.description ?? ""} /></Field>
            <ImageField name="imageUrl" defaultValue={editing?.imageUrl} label="Kategori görseli" />
            <Field label="SEO başlığı"><Input name="seoTitle" defaultValue={editing?.seoTitle ?? ""} /></Field>
            <Field label="SEO açıklaması"><Textarea name="seoDescription" rows={2} defaultValue={editing?.seoDescription ?? ""} /></Field>
            <Checkbox name="isActive" label="Aktif" defaultChecked={editing?.isActive ?? true} />
            {!editing && <Checkbox name="addToMenu" label="Ana menüye de ekle" defaultChecked />}
            <SubmitButton>{editing ? "Kaydet" : "Kategori oluştur"}</SubmitButton>
          </ActionForm>
          {editing && (
            <form action={deleteCategoryAction} className="mt-4 border-t border-slate-100 pt-4">
              <input type="hidden" name="id" value={editing.id} />
              <SubmitButton variant="danger" size="sm" confirm="Kategori silinsin mi? Haberler kategorisiz kalır, alt kategoriler ana kategoriye dönüşür.">Kategoriyi sil</SubmitButton>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
