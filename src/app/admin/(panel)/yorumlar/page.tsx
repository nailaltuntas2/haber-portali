import Link from "next/link";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { PageHeader, StatusBadge, Pagination, btnCls } from "@/components/admin/ui";
import { moderateCommentsAction } from "../../_actions/media";
import { formatDate } from "@/lib/format";
import type { CommentStatus } from "@prisma/client";

export const metadata = { title: "Yorumlar" };
const PER = 40;
const TABS = [["PENDING", "Onay bekleyen"], ["APPROVED", "Onaylanan"], ["SPAM", "Spam"], ["REJECTED", "Reddedilen"]] as const;

export default async function CommentsAdmin({ searchParams }: { searchParams: Promise<{ durum?: string; sayfa?: string }> }) {
  await requirePermission("comment.moderate");
  const sp = await searchParams;
  const status = (TABS.find(([k]) => k === sp.durum)?.[0] ?? "PENDING") as CommentStatus;
  const page = Math.max(1, Number(sp.sayfa) || 1);
  const [items, total, counts] = await Promise.all([
    db.comment.findMany({ where: { status }, orderBy: { createdAt: "desc" }, skip: (page - 1) * PER, take: PER, include: { article: { select: { title: true, slug: true } } } }),
    db.comment.count({ where: { status } }),
    db.comment.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);
  return (
    <div>
      <PageHeader title="Yorum moderasyonu" description="Yasaklı kelime filtresi ve onay ayarları Site Ayarları › Yorumlar bölümündedir." />
      <div className="no-scrollbar mb-4 flex gap-1 overflow-x-auto whitespace-nowrap border-b border-slate-200">
        {TABS.map(([k, l]) => (
          <Link key={k} href={`/admin/yorumlar?durum=${k}`} className={`-mb-px border-b-2 px-3 py-2 text-sm ${k === status ? "border-blue-700 font-semibold text-blue-700" : "border-transparent text-slate-600"}`}>
            {l} ({counts.find((c) => c.status === k)?._count._all ?? 0})
          </Link>
        ))}
      </div>
      <form action={moderateCommentsAction}>
        <div className="mb-3 flex flex-wrap gap-2">
          <button name="op" value="APPROVED" className={btnCls("primary", "sm")}>Seçilenleri onayla</button>
          <button name="op" value="REJECTED" className={btnCls("secondary", "sm")}>Reddet</button>
          <button name="op" value="SPAM" className={btnCls("secondary", "sm")}>Spam olarak işaretle</button>
          <button name="op" value="delete" className={btnCls("danger", "sm")}>Sil</button>
        </div>
        {!items.length && <p className="rounded-xl border bg-white p-6 text-center text-sm text-slate-500">Bu listede yorum yok.</p>}
        <ul className="space-y-2">
          {items.map((c) => (
            <li key={c.id} className="flex gap-3 rounded-xl border border-slate-200 bg-white p-4">
              <input type="checkbox" name="ids" value={c.id} aria-label="Seç" className="mt-1 h-4 w-4 accent-blue-700" />
              <div className="flex-1 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <b>{c.name}</b>{c.email && <span className="text-slate-400">{c.email}</span>}<StatusBadge status={c.status} />
                  <span className="text-xs text-slate-400">{formatDate(c.createdAt)}</span>
                </div>
                <p className="mt-1 whitespace-pre-line text-slate-800">{c.content}</p>
                {c.flagReason && <p className="mt-1 text-xs text-red-600">Filtre: {c.flagReason}</p>}
                <Link href={`/haber/${c.article.slug}`} target="_blank" className="mt-1 block text-xs text-blue-700">{c.article.title}</Link>
              </div>
            </li>
          ))}
        </ul>
      </form>
      <Pagination page={page} total={total} perPage={PER} baseHref={(p) => `/admin/yorumlar?durum=${status}&sayfa=${p}`} />
    </div>
  );
}
