import Link from "next/link";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { PageHeader, Card, Field, Input, Checkbox, Textarea, Table, Badge, btnCls } from "@/components/admin/ui";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { RichEditor } from "@/components/admin/rich-editor";
import { MoveButtons } from "@/components/admin/move-buttons";
import { savePageAction, deletePageAction } from "../../_actions/structure";

export const metadata = { title: "Sabit sayfalar" };

export default async function PagesAdmin({ searchParams }: { searchParams: Promise<{ duzenle?: string; yeni?: string; ok?: string }> }) {
  await requirePermission("page.manage");
  const sp = await searchParams;
  const pages = await db.page.findMany({ orderBy: { order: "asc" } });
  const editing = sp.duzenle ? pages.find((p) => p.id === sp.duzenle) : null;
  if (editing || sp.yeni) {
    return (
      <div>
        <PageHeader title={editing ? `Sayfa: ${editing.title}` : "Yeni sayfa"} actions={<Link href="/admin/sayfalar" className={btnCls("secondary")}>← Sayfalar</Link>} />
        <Card>
          <ActionForm action={savePageAction} className="space-y-4">
            {editing && <input type="hidden" name="id" value={editing.id} />}
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Başlık"><Input name="title" defaultValue={editing?.title} required /></Field>
              <Field label="Adres" hint="/sayfa/…"><Input name="slug" defaultValue={editing?.slug} /></Field>
            </div>
            <RichEditor name="content" defaultValue={editing?.content ?? ""} />
            <Field label="SEO açıklaması"><Textarea name="seoDescription" rows={2} defaultValue={editing?.seoDescription ?? ""} /></Field>
            <Checkbox name="isActive" label="Yayında" defaultChecked={editing?.isActive ?? true} />
            <Checkbox name="showInFooter" label="Alt bilgide bağlantı göster" defaultChecked={editing?.showInFooter ?? true} />
            <SubmitButton>Kaydet</SubmitButton>
          </ActionForm>
          {editing && <form action={deletePageAction} className="mt-4 border-t pt-4"><input type="hidden" name="id" value={editing.id} /><SubmitButton variant="danger" size="sm" confirm="Sayfa silinsin mi?">Sil</SubmitButton></form>}
        </Card>
      </div>
    );
  }
  return (
    <div>
      <PageHeader title="Sabit sayfalar" description="Künye, KVKK aydınlatma metni, gizlilik ve çerez politikası, iletişim gibi sayfalar." actions={<Link href="/admin/sayfalar?yeni=1" className={btnCls()}>+ Sayfa ekle</Link>} />
      {sp.ok && <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">Kaydedildi.</p>}
      <Table head={["Sıra", "Başlık", "Adres", "Durum", ""]} empty={!pages.length}>
        {pages.map((p) => (
          <tr key={p.id}>
            <td className="px-3 py-2"><MoveButtons model="page" id={p.id} /></td>
            <td className="px-3 py-2 font-medium">{p.title}</td>
            <td className="px-3 py-2 text-slate-500">/sayfa/{p.slug}</td>
            <td className="px-3 py-2">{p.isActive ? <Badge color="green">Yayında</Badge> : <Badge>Pasif</Badge>}</td>
            <td className="px-3 py-2 text-right"><Link href={`/admin/sayfalar?duzenle=${p.id}`} className={btnCls("secondary", "sm")}>Düzenle</Link></td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
