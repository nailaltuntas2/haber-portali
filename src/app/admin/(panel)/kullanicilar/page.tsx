import Link from "next/link";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { PageHeader, LinkButton, Table, Badge, btnCls } from "@/components/admin/ui";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Kullanıcılar" };
export default async function UsersPage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  await requirePermission("user.manage");
  const sp = await searchParams;
  const users = await db.user.findMany({ orderBy: [{ isActive: "desc" }, { name: "asc" }], include: { role: true, _count: { select: { articles: true } } } });
  return (
    <div>
      <PageHeader title="Kullanıcılar" actions={<LinkButton href="/admin/kullanicilar/yeni">+ Kullanıcı ekle</LinkButton>} />
      {sp.ok && <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">Kullanıcı kaydedildi.</p>}
      <Table head={["Ad", "E-posta", "Rol", "Haber", "2FA", "Son giriş", "Durum", ""]}>
        {users.map((u) => (
          <tr key={u.id}>
            <td className="px-3 py-2 font-medium">{u.name}{u.showAsColumnist && <span className="ml-1"><Badge color="violet">Köşe yazarı</Badge></span>}{u.isSample && <span className="ml-1"><Badge>Örnek</Badge></span>}</td>
            <td className="px-3 py-2 text-slate-600">{u.email}</td>
            <td className="px-3 py-2">{u.role.name}</td>
            <td className="px-3 py-2">{u._count.articles}</td>
            <td className="px-3 py-2">{u.twoFactorEnabled ? <Badge color="green">Açık</Badge> : <Badge color="amber">Kapalı</Badge>}</td>
            <td className="whitespace-nowrap px-3 py-2 text-slate-500">{formatDate(u.lastLoginAt)}</td>
            <td className="px-3 py-2">{u.isActive ? <Badge color="green">Aktif</Badge> : <Badge>Pasif</Badge>}</td>
            <td className="px-3 py-2"><Link className={btnCls("secondary", "sm")} href={`/admin/kullanicilar/${u.id}`}>Düzenle</Link></td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
