import Link from "next/link";
import { db } from "@/lib/db";
import { SECTION_TYPES } from "@/lib/labels";
import { requirePermission } from "@/lib/auth";
import { PageHeader, Card, Field, Input, Select, Checkbox, Textarea, Badge, btnCls } from "@/components/admin/ui";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { MoveButtons } from "@/components/admin/move-buttons";
import { saveHomeSectionAction, toggleHomeSectionAction, deleteHomeSectionAction } from "../../_actions/structure";

export const metadata = { title: "Ana sayfa düzeni" };

const LAYOUTS = { slider: "Kaydırmalı (manşet)", grid: "Izgara", "big-left": "Solda büyük + liste", list: "Liste", "list-sidebar": "Liste + yan sütun", numbered: "Numaralı liste", carousel: "Yatay kaydırma" };
const PLACEMENTS = ["home_top", "home_middle", "home_bottom"];

export default async function HomeLayoutPage({ searchParams }: { searchParams: Promise<{ duzenle?: string; ok?: string }> }) {
  await requirePermission("homepage.manage");
  const sp = await searchParams;
  const [sections, cats] = await Promise.all([
    db.homeSection.findMany({ orderBy: { order: "asc" }, include: { category: { select: { name: true } } } }),
    db.category.findMany({ orderBy: [{ order: "asc" }], select: { id: true, name: true, parentId: true } }),
  ]);
  const editing = sp.duzenle ? sections.find((s) => s.id === sp.duzenle) : null;
  const cfg = (editing?.config ?? {}) as { placement?: string; html?: string; moreLink?: string };

  return (
    <div>
      <PageHeader title="Ana sayfa düzeni" description="Bölümlerin sırasını, görünürlüğünü, içeriğini ve tasarımını buradan yönetin. Son dakika bandı ve menü her sayfada üstte yer alır." actions={<Link href="/" target="_blank" className={btnCls("secondary")}>Ana sayfayı aç ↗</Link>} />
      {sp.ok && <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">Kaydedildi.</p>}
      <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
        <ul className="space-y-2">
          {sections.map((s, i) => (
            <li key={s.id} className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-white px-4 py-3 shadow-sm ${s.isVisible ? "border-slate-200" : "border-dashed border-slate-300 opacity-60"}`}>
              <div className="flex items-center gap-3">
                <span className="w-6 text-center text-sm font-bold text-slate-400">{i + 1}</span>
                <MoveButtons model="homeSection" id={s.id} />
                <div>
                  <p className="font-medium">{s.title}</p>
                  <p className="text-xs text-slate-500">{SECTION_TYPES[s.type]}{s.category ? ` · ${s.category.name}` : ""} · {LAYOUTS[s.layout as keyof typeof LAYOUTS] ?? s.layout} · {s.itemCount} içerik</p>
                </div>
                {!s.isVisible && <Badge>Gizli</Badge>}
              </div>
              <div className="flex gap-1">
                <form action={toggleHomeSectionAction}><input type="hidden" name="id" value={s.id} /><button className={btnCls("ghost", "sm")}>{s.isVisible ? "Gizle" : "Göster"}</button></form>
                <Link href={`/admin/ana-sayfa?duzenle=${s.id}`} className={btnCls("secondary", "sm")}>Düzenle</Link>
                <form action={deleteHomeSectionAction}><input type="hidden" name="id" value={s.id} /><SubmitButton variant="ghost" size="sm" confirm="Bölüm silinsin mi?">Sil</SubmitButton></form>
              </div>
            </li>
          ))}
        </ul>
        <Card title={editing ? `Düzenle: ${editing.title}` : "Bölüm ekle"} actions={editing && <Link href="/admin/ana-sayfa" className="text-sm text-blue-700">Yeni ekle</Link>}>
          <ActionForm key={editing?.id ?? "new"} action={saveHomeSectionAction} className="space-y-3" resetOnSuccess={!editing}>
            {editing && <input type="hidden" name="id" value={editing.id} />}
            <Field label="Bölüm türü">
              <Select name="type" defaultValue={editing?.type ?? "CATEGORY"}>
                {Object.entries(SECTION_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </Select>
            </Field>
            <Field label="Başlık"><Input name="title" defaultValue={editing?.title} required /></Field>
            <Field label="Kategori" hint="Kategori bloğu için zorunlu">
              <Select name="categoryId" defaultValue={editing?.categoryId ?? ""}>
                <option value="">—</option>
                {cats.map((c) => <option key={c.id} value={c.id}>{c.parentId ? "— " : ""}{c.name}</option>)}
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="İçerik sayısı"><Input type="number" name="itemCount" min={1} max={30} defaultValue={editing?.itemCount ?? 6} /></Field>
              <Field label="Yerleşim">
                <Select name="layout" defaultValue={editing?.layout ?? "grid"}>
                  {Object.entries(LAYOUTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </Select>
              </Field>
              <Field label="Arka plan">
                <Select name="background" defaultValue={editing?.background ?? ""}>
                  <option value="">Beyaz</option><option value="tinted">Açık gri</option><option value="dark">Koyu</option><option value="brand">Site rengi</option>
                </Select>
              </Field>
              <Field label="Vurgu rengi"><Input type="color" name="accentColor" defaultValue={editing?.accentColor || "#e4572e"} className="h-10 !p-1" /></Field>
            </div>
            <Field label="Reklam yerleşimi" hint="Yalnızca reklam bölümü için">
              <Select name="placement" defaultValue={cfg.placement ?? ""}>
                <option value="">—</option>
                {PLACEMENTS.map((p) => <option key={p}>{p}</option>)}
              </Select>
            </Field>
            <Field label="Tümü bağlantısı" hint="İsteğe bağlı, ör. /ekonomi"><Input name="moreLink" defaultValue={cfg.moreLink ?? ""} /></Field>
            <Field label="Özel HTML" hint="Yalnızca özel HTML bölümü için"><Textarea name="html" rows={4} defaultValue={cfg.html ?? ""} className="font-mono text-xs" /></Field>
            <Checkbox name="isVisible" label="Görünür" defaultChecked={editing?.isVisible ?? true} />
            <SubmitButton>{editing ? "Kaydet" : "Bölüm ekle"}</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </div>
  );
}
