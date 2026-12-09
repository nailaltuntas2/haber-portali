import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { PageHeader, Card } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/forms";
import { UserForm } from "../user-form";
import { terminateSessionsAction } from "../../../_actions/people";
import { formatDate, timeAgo } from "@/lib/format";

export const metadata = { title: "Kullanıcı düzenle" };
export default async function EditUser({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("user.manage");
  const { id } = await params;
  const user = await db.user.findUnique({ where: { id } });
  if (!user) notFound();
  const [sessions, logs] = await Promise.all([
    db.session.findMany({ where: { userId: id, expiresAt: { gt: new Date() } }, orderBy: { lastSeenAt: "desc" } }),
    db.auditLog.findMany({ where: { userId: id }, orderBy: { createdAt: "desc" }, take: 20 }),
  ]);
  return (
    <div className="space-y-6">
      <PageHeader title={user.name} description={`Oluşturulma: ${formatDate(user.createdAt)} · Son giriş: ${formatDate(user.lastLoginAt) || "—"}`} />
      <UserForm user={user} />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title={`Açık oturumlar (${sessions.length})`} actions={sessions.length > 0 && (
          <form action={terminateSessionsAction}><input type="hidden" name="id" value={user.id} /><SubmitButton variant="secondary" size="sm">Tüm oturumları kapat</SubmitButton></form>
        )}>
          <ul className="space-y-1 text-xs text-slate-600">{sessions.map((s) => <li key={s.id}>{s.ip} · {s.userAgent?.slice(0, 60)} · {timeAgo(s.lastSeenAt)}</li>)}</ul>
        </Card>
        <Card title="Son işlemler">
          <ul className="space-y-1 text-sm">{logs.map((l) => <li key={l.id} className="flex justify-between gap-2"><span>{l.summary ?? l.action}</span><span className="shrink-0 text-xs text-slate-400">{timeAgo(l.createdAt)}</span></li>)}</ul>
        </Card>
      </div>
    </div>
  );
}
