import Link from "next/link";
import { db } from "@/lib/db";
import { PLACEMENT_LABELS } from "@/lib/labels";
import { requirePermission } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { PageHeader, Card, Field, Input, Select, Checkbox, Textarea, Table, Badge, btnCls } from "@/components/admin/ui";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { ImageField } from "@/components/admin/media-fields";
import { saveAdAction, deleteAdAction } from "../../_actions/structure";
import { toLocalInput } from "@/lib/format";

export const metadata = { title: "Reklam alanları" };

export default async function AdsPage({ searchParams }: { searchParams: Promise<{ duzenle?: string; yeni?: string; ok?: string }> }) {
  await requirePermission("ads.manage");
  const sp = await searchParams;
  const [ads, cats, settings] = await Promise.all([
    db.adSlot.findMany({ orderBy: [{ placement: "asc" }, { priority: "desc" }], include: { category: { select: { name: true } } } }),
    db.category.findMany({ orderBy: { order: "asc" }, select: { id: true, name: true } }),
    getSettings(),
  ]);
  const editing = sp.duzenle ? ads.find((a) => a.id === sp.duzenle) : null;
  const showForm = !!editing || !!sp.yeni;

  return (
    <div>
      <PageHeader title="Reklam alanları" description="Görsel reklam, AdSense / Ad Manager kodu veya video öncesi reklam tanımlayın. Sponsorlu haberler haber düzenleme ekranından işaretlenir."
        actions={<Link href="/admin/reklamlar?yeni=1" className={btnCls()}>+ Reklam ekle</Link>} />
      {sp.ok && <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">Kaydedildi.</p>}
      {!settings.integrations.adsenseClientId && <p className="mb-4 rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-800">Google AdSense otomatik reklam kodu için yayıncı kimliğinizi <Link className="underline" href="/admin/ayarlar?grup=integrations">Site Ayarları › Entegrasyonlar</Link> bölümüne girin. Manuel reklam birimleri için kodu buradaki &quot;Kod&quot; alanına yapıştırın.</p>}
      <div className={`grid gap-6 ${showForm ? "xl:grid-cols-[1fr_440px]" : ""}`}>
        <Table head={["Reklam", "Yerleşim", "Tür", "Cihaz", "Durum", "Gösterim / Tıklama", ""]} empty={!ads.length}>
          {ads.map((a) => (
            <tr key={a.id}>
              <td className="px-3 py-2 font-medium">{a.name}{a.category && <span className="block text-xs text-slate-500">Kategori: {a.category.name}</span>}</td>
              <td className="px-3 py-2 text-slate-600">{PLACEMENT_LABELS[a.placement] ?? a.placement}</td>
              <td className="px-3 py-2">{{ IMAGE: "Görsel", CODE: "Kod", VIDEO: "Video" }[a.type]}</td>
              <td className="px-3 py-2">{{ ALL: "Tümü", DESKTOP: "Masaüstü", MOBILE: "Mobil" }[a.device]}</td>
              <td className="px-3 py-2">{a.isActive ? <Badge color="green">Aktif</Badge> : <Badge>Pasif</Badge>}</td>
              <td className="px-3 py-2 text-slate-600">{a.impressions.toLocaleString("tr-TR")} / {a.clicks.toLocaleString("tr-TR")}</td>
              <td className="px-3 py-2"><Link className={btnCls("secondary", "sm")} href={`/admin/reklamlar?duzenle=${a.id}`}>Düzenle</Link></td>
            </tr>
          ))}
        </Table>
        {showForm && (
          <Card title={editing ? `Düzenle: ${editing.name}` : "Yeni reklam"}>
            <ActionForm key={editing?.id ?? "new"} action={saveAdAction} className="space-y-3">
              {editing && <input type="hidden" name="id" value={editing.id} />}
              <Field label="Reklam adı"><Input name="name" defaultValue={editing?.name} required /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Yerleşim">
                  <Select name="placement" defaultValue={editing?.placement ?? "sidebar"}>
                    {Object.entries(PLACEMENT_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </Select>
                </Field>
                <Field label="Tür">
                  <Select name="type" defaultValue={editing?.type ?? "IMAGE"}>
                    <option value="IMAGE">Görsel + bağlantı</option><option value="CODE">Kod (AdSense, Ad Manager, özel)</option><option value="VIDEO">Video öncesi reklam</option>
                  </Select>
                </Field>
                <Field label="Cihaz">
                  <Select name="device" defaultValue={editing?.device ?? "ALL"}><option value="ALL">Tümü</option><option value="DESKTOP">Masaüstü</option><option value="MOBILE">Mobil</option></Select>
                </Field>
                <Field label="Öncelik"><Input type="number" name="priority" defaultValue={editing?.priority ?? 0} /></Field>
              </div>
              <Field label="Yalnızca bu kategoride (isteğe bağlı)">
                <Select name="categoryId" defaultValue={editing?.categoryId ?? ""}><option value="">Tüm sayfalar</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
              </Field>
              <ImageField name="imageUrl" defaultValue={editing?.imageUrl} label="Reklam görseli (görsel türü)" />
              <Field label="Tıklama bağlantısı"><Input name="linkUrl" defaultValue={editing?.linkUrl ?? ""} placeholder="https://" /></Field>
              <Field label="Kod" hint="AdSense / Ad Manager reklam birimi kodu"><Textarea name="code" rows={5} defaultValue={editing?.code ?? ""} className="font-mono text-xs" /></Field>
              <Field label="Video reklam dosyası adresi" hint="MP4 adresi (yalnızca yüklenen videolarda oynatılır)"><Input name="videoUrl" defaultValue={editing?.videoUrl ?? ""} /></Field>
              <Field label="Kaç saniye sonra geçilebilir"><Input type="number" name="skipAfter" defaultValue={editing?.skipAfter ?? 5} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Başlangıç"><Input type="datetime-local" name="startsAt" defaultValue={toLocalInput(editing?.startsAt)} /></Field>
                <Field label="Bitiş"><Input type="datetime-local" name="endsAt" defaultValue={toLocalInput(editing?.endsAt)} /></Field>
              </div>
              <Checkbox name="isActive" label="Aktif" defaultChecked={editing?.isActive ?? true} />
              <SubmitButton>Kaydet</SubmitButton>
            </ActionForm>
            {editing && (
              <form action={deleteAdAction} className="mt-4 border-t pt-4"><input type="hidden" name="id" value={editing.id} /><SubmitButton variant="danger" size="sm" confirm="Reklam silinsin mi?">Sil</SubmitButton></form>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}
