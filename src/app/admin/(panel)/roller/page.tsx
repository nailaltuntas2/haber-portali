import Link from "next/link";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { PERMISSIONS } from "@/lib/permissions";
import { PageHeader, Card, Field, Input, Badge, btnCls } from "@/components/admin/ui";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { saveRoleAction, deleteRoleAction } from "../../_actions/people";

export const metadata = { title: "Roller ve yetkiler" };
export default async function RolesPage({ searchParams }: { searchParams: Promise<{ duzenle?: string; hata?: string }> }) {
  await requirePermission("role.manage");
  const sp = await searchParams;
  const roles = await db.role.findMany({ orderBy: { createdAt: "asc" }, include: { _count: { select: { users: true } } } });
  const editing = sp.duzenle ? roles.find((r) => r.id === sp.duzenle) : null;
  return (
    <div>
      <PageHeader title="Roller ve yetkiler" description="Her rol için yetkileri tek tek belirleyin. Değişiklikler kullanıcının bir sonraki isteğinde geçerli olur." />
      {sp.hata && <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">Sistem rolleri ve kullanıcısı olan roller silinemez.</p>}
      <div className="grid gap-6 xl:grid-cols-[1fr_480px]">
        <div className="space-y-2">
          {roles.map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-4">
              <div>
                <p className="font-semibold">{r.name} {r.isSystem && <Badge>Sistem</Badge>}</p>
                <p className="text-xs text-slate-500">{r.description} · {r._count.users} kullanıcı · {r.permissions.includes("*") ? "Tüm yetkiler" : `${r.permissions.length} yetki`}</p>
              </div>
              {!r.permissions.includes("*") && <Link className={btnCls("secondary", "sm")} href={`/admin/roller?duzenle=${r.id}`}>Yetkileri düzenle</Link>}
            </div>
          ))}
        </div>
        <Card title={editing ? `Rol: ${editing.name}` : "Yeni rol"} actions={editing && <Link href="/admin/roller" className="text-sm text-blue-700">Yeni rol</Link>}>
          <ActionForm key={editing?.id ?? "new"} action={saveRoleAction} className="space-y-3">
            {editing && <input type="hidden" name="id" value={editing.id} />}
            <Field label="Rol adı"><Input name="name" defaultValue={editing?.name} required /></Field>
            <Field label="Açıklama"><Input name="description" defaultValue={editing?.description ?? ""} /></Field>
            <fieldset className="space-y-1.5 rounded-lg border border-slate-200 p-3">
              <legend className="px-1 text-sm font-medium">Yetkiler</legend>
              {Object.entries(PERMISSIONS).map(([k, label]) => (
                <label key={k} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="perms" value={k} defaultChecked={editing?.permissions.includes(k)} className="h-4 w-4 accent-blue-700" />
                  {label} <code className="text-[10px] text-slate-400">{k}</code>
                </label>
              ))}
            </fieldset>
            <SubmitButton>Kaydet</SubmitButton>
          </ActionForm>
          {editing && !editing.isSystem && (
            <form action={deleteRoleAction} className="mt-4 border-t pt-4"><input type="hidden" name="id" value={editing.id} /><SubmitButton variant="danger" size="sm" confirm="Rol silinsin mi?">Rolü sil</SubmitButton></form>
          )}
        </Card>
      </div>
    </div>
  );
}
