import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { PageHeader, Table, Pagination, Input, Select, btnCls } from "@/components/admin/ui";
import { formatDate } from "@/lib/format";
import type { Prisma } from "@prisma/client";

export const metadata = { title: "İşlem kayıtları" };
const PER = 50;
export default async function AuditPage({ searchParams }: { searchParams: Promise<{ sayfa?: string; kullanici?: string; q?: string }> }) {
  await requirePermission("audit.view");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.sayfa) || 1);
  const where: Prisma.AuditLogWhereInput = {
    ...(sp.kullanici ? { userId: sp.kullanici } : {}),
    ...(sp.q ? { OR: [{ action: { contains: sp.q } }, { summary: { contains: sp.q, mode: "insensitive" } }] } : {}),
  };
  const [logs, total, users] = await Promise.all([
    db.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PER, take: PER, include: { user: { select: { name: true } } } }),
    db.auditLog.count({ where }),
    db.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  return (
    <div>
      <PageHeader title="İşlem kayıtları" description="Kim, neyi, ne zaman oluşturdu, düzenledi, onayladı ve yayınladı." />
      <form className="mb-4 flex flex-wrap gap-2">
        <Input name="q" defaultValue={sp.q} placeholder="İşlem ara…" className="!w-64" />
        <Select name="kullanici" defaultValue={sp.kullanici ?? ""} className="!w-auto"><option value="">Tüm kullanıcılar</option>{users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</Select>
        <button className={btnCls("secondary")}>Filtrele</button>
      </form>
      <Table head={["Tarih", "Kullanıcı", "İşlem", "Açıklama", "IP"]} empty={!logs.length}>
        {logs.map((l) => (
          <tr key={l.id}>
            <td className="whitespace-nowrap px-3 py-2 text-slate-500">{formatDate(l.createdAt)}</td>
            <td className="px-3 py-2">{l.user?.name ?? "Sistem"}</td>
            <td className="px-3 py-2"><code className="text-xs">{l.action}</code></td>
            <td className="px-3 py-2">{l.summary}</td>
            <td className="px-3 py-2 text-xs text-slate-400">{l.ip}</td>
          </tr>
        ))}
      </Table>
      <Pagination page={page} total={total} perPage={PER} baseHref={(p) => `/admin/islem-kayitlari?${new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), ...(sp.kullanici ? { kullanici: sp.kullanici } : {}), sayfa: String(p) })}`} />
    </div>
  );
}
