import Link from "next/link";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { PageHeader, Card, Field, Input, Select, Checkbox, Badge, btnCls } from "@/components/admin/ui";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { MoveButtons } from "@/components/admin/move-buttons";
import { saveMenuItemAction, deleteMenuItemAction } from "../../_actions/structure";
import type { MenuLocation } from "@prisma/client";

export const metadata = { title: "Menüler" };
const LOCS: { key: MenuLocation; label: string }[] = [
  { key: "HEADER", label: "Ana menü (üst)" }, { key: "FOOTER", label: "Alt bilgi menüsü" }, { key: "MOBILE_BOTTOM", label: "Mobil sabit alt menü" },
];

export default async function MenusPage({ searchParams }: { searchParams: Promise<{ konum?: string; duzenle?: string }> }) {
  await requirePermission("menu.manage");
  const sp = await searchParams;
  const loc = (LOCS.find((l) => l.key === sp.konum)?.key ?? "HEADER") as MenuLocation;
  const [items, cats] = await Promise.all([
    db.menuItem.findMany({ where: { location: loc }, orderBy: { order: "asc" }, include: { category: { select: { name: true, slug: true } } } }),
    db.category.findMany({ orderBy: [{ order: "asc" }], select: { id: true, name: true, parentId: true } }),
  ]);
  const top = items.filter((i) => !i.parentId);
  const editing = sp.duzenle ? items.find((i) => i.id === sp.duzenle) : null;

  return (
    <div>
      <PageHeader title="Menüler" description="Menü öğelerini ekleyin, alt menü oluşturun ve sıralayın. Kategoriye bağlı öğeler kategori adresine gider." />
      <div className="no-scrollbar mb-4 flex gap-1 overflow-x-auto whitespace-nowrap border-b border-slate-200">
        {LOCS.map((l) => (
          <Link key={l.key} href={`/admin/menuler?konum=${l.key}`} className={`-mb-px border-b-2 px-3 py-2 text-sm ${l.key === loc ? "border-blue-700 font-semibold text-blue-700" : "border-transparent text-slate-600"}`}>{l.label}</Link>
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-[1fr_400px]">
        <Card>
          {!top.length && <p className="text-sm text-slate-500">Bu menüde öğe yok.</p>}
          <ul className="space-y-2">
            {top.map((i) => (
              <li key={i.id} className="rounded-lg border border-slate-200">
                <Row item={i} loc={loc} />
                {items.filter((c) => c.parentId === i.id).length > 0 && (
                  <ul className="space-y-1 border-t border-slate-100 bg-slate-50 py-1 pl-8 pr-2">
                    {items.filter((c) => c.parentId === i.id).map((c) => <li key={c.id}><Row item={c} loc={loc} /></li>)}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </Card>
        <Card title={editing ? `Düzenle: ${editing.label}` : "Menü öğesi ekle"} actions={editing && <Link href={`/admin/menuler?konum=${loc}`} className="text-sm text-blue-700">Yeni ekle</Link>}>
          <ActionForm key={editing?.id ?? "new"} action={saveMenuItemAction} className="space-y-3" resetOnSuccess={!editing}>
            {editing && <input type="hidden" name="id" value={editing.id} />}
            <input type="hidden" name="location" value={loc} />
            <Field label="Menü adı"><Input name="label" defaultValue={editing?.label} required /></Field>
            <Field label="Kategori" hint="Kategori seçerseniz bağlantı alanı yok sayılır.">
              <Select name="categoryId" defaultValue={editing?.categoryId ?? ""}>
                <option value="">— Kategori yok, bağlantı kullan —</option>
                {cats.map((c) => <option key={c.id} value={c.id}>{c.parentId ? "— " : ""}{c.name}</option>)}
              </Select>
            </Field>
            <Field label="Bağlantı" hint="/son-dakika, /video, https://… gibi"><Input name="url" defaultValue={editing?.url ?? ""} /></Field>
            <Field label="Üst menü (alt menü yapmak için)">
              <Select name="parentId" defaultValue={editing?.parentId ?? ""}>
                <option value="">Yok</option>
                {top.filter((t) => t.id !== editing?.id).map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
              </Select>
            </Field>
            {loc === "MOBILE_BOTTOM" && (
              <Field label="Simge">
                <Select name="icon" defaultValue={editing?.icon ?? "home"}>
                  {["home", "bolt", "play", "search", "star", "grid", "photo", "user"].map((x) => <option key={x}>{x}</option>)}
                </Select>
              </Field>
            )}
            <Checkbox name="isActive" label="Görünür" defaultChecked={editing?.isActive ?? true} />
            <Checkbox name="highlight" label="Vurgulu göster (ör. Son Dakika)" defaultChecked={editing?.highlight} />
            <Checkbox name="openInNewTab" label="Yeni sekmede aç" defaultChecked={editing?.openInNewTab} />
            <SubmitButton>{editing ? "Kaydet" : "Ekle"}</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </div>
  );
}

function Row({ item, loc }: { item: { id: string; label: string; url: string | null; isActive: boolean; highlight: boolean; category: { name: string; slug: string } | null }; loc: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
        <MoveButtons model="menuItem" id={item.id} />
        <span className="font-medium">{item.label}</span>
        <span className="break-all text-xs text-slate-400">{item.category ? `Kategori: /${item.category.slug}` : item.url}</span>
        {!item.isActive && <Badge>Gizli</Badge>}
        {item.highlight && <Badge color="red">Vurgulu</Badge>}
      </div>
      <div className="flex gap-1">
        <Link href={`/admin/menuler?konum=${loc}&duzenle=${item.id}`} className={btnCls("secondary", "sm")}>Düzenle</Link>
        <form action={deleteMenuItemAction}><input type="hidden" name="id" value={item.id} /><SubmitButton variant="ghost" size="sm" confirm="Menü öğesi silinsin mi?">Sil</SubmitButton></form>
      </div>
    </div>
  );
}
