import Link from "next/link";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { PageHeader, Card, Input, btnCls, StatusBadge } from "@/components/admin/ui";
import { headlineAction } from "../../_actions/media";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Manşet yönetimi" };
/* eslint-disable @next/next/no-img-element */

function Btn({ id, op, label, pos }: { id: string; op: string; label: string; pos?: string }) {
  return (
    <form action={headlineAction}>
      <input type="hidden" name="id" value={id} /><input type="hidden" name="op" value={op} />{pos && <input type="hidden" name="pos" value={pos} />}
      <button className={btnCls(op === "add" ? "primary" : "secondary", "sm")}>{label}</button>
    </form>
  );
}

export default async function HeadlinesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requirePermission("headline.manage");
  const sp = await searchParams;
  const s = await getSettings();
  const [current, candidates] = await Promise.all([
    db.article.findMany({ where: { isHeadline: true, status: { in: ["PUBLISHED", "SCHEDULED"] } }, orderBy: [{ headlineOrder: "asc" }, { publishedAt: "desc" }], select: { id: true, title: true, headlineTitle: true, coverImage: true, headlineImage: true, publishedAt: true, status: true } }),
    db.article.findMany({
      where: { isHeadline: false, status: { in: ["PUBLISHED", "SCHEDULED"] }, ...(sp.q ? { title: { contains: sp.q, mode: "insensitive" } } : {}) },
      orderBy: { publishedAt: "desc" }, take: 20, select: { id: true, title: true, coverImage: true, publishedAt: true, status: true },
    }),
  ]);
  return (
    <div>
      <PageHeader title="Manşet yönetimi" description={`Manşet modu: ${s.headline.mode === "manual" ? "Elle seçim" : "Otomatik (son haberler)"} · ${s.headline.count} haber gösterilir. Modu Site Ayarları › Manşet bölümünden değiştirebilirsiniz.`} />
      {s.headline.mode === "auto" && <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">Otomatik mod açık: aşağıdaki sıralama, mod &quot;Elle&quot; yapılınca kullanılır.</p>}
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title={`Manşetteki haberler (${current.length})`}>
          <ol className="space-y-2">
            {current.map((a, i) => (
              <li key={a.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 p-2">
                <span className="w-6 text-center font-bold text-slate-400">{i + 1}</span>
                <img src={a.headlineImage || a.coverImage || ""} alt="" className="h-12 w-20 rounded bg-slate-100 object-cover" />
                <div className="min-w-0 flex-1 basis-40 text-sm">
                  <Link href={`/admin/haberler/${a.id}`} className="line-clamp-2 font-medium hover:text-blue-700">{a.headlineTitle || a.title}</Link>
                  <span className="text-xs text-slate-500">{formatDate(a.publishedAt)}</span> {a.status !== "PUBLISHED" && <StatusBadge status={a.status} />}
                </div>
                <div className="flex gap-1">
                  <Btn id={a.id} op="up" label="↑" /><Btn id={a.id} op="down" label="↓" /><Btn id={a.id} op="remove" label="Çıkar" />
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-xs text-slate-500">Manşet görselini ve başlığını haber düzenleme ekranındaki &quot;Manşet görünümü&quot; kutusundan değiştirebilirsiniz.</p>
        </Card>
        <Card title="Manşete haber ekle">
          <form className="mb-3"><Input name="q" defaultValue={sp.q} placeholder="Haber ara…" /></form>
          <ul className="space-y-2">
            {candidates.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 p-2">
                <img src={a.coverImage || ""} alt="" className="h-12 w-20 rounded bg-slate-100 object-cover" />
                <div className="min-w-0 flex-1 basis-40 text-sm"><p className="line-clamp-2">{a.title}</p><span className="text-xs text-slate-500">{formatDate(a.publishedAt)}</span></div>
                <div className="flex gap-1"><Btn id={a.id} op="add" pos="top" label="Başa ekle" /><Btn id={a.id} op="add" label="Sona ekle" /></div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
