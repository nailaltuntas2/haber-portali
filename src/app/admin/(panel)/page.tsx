/* eslint-disable react-hooks/purity -- sunucu bileşeni, her istekte yeniden hesaplanır */
import Link from "next/link";
import { db } from "@/lib/db";
import { requirePermission, can } from "@/lib/auth";
import { Card, PageHeader, LinkButton } from "@/components/admin/ui";
import { formatDate, timeAgo, compactNumber } from "@/lib/format";

export const metadata = { title: "Gösterge Paneli" };

function startOfToday() {
  // İstanbul saatine göre gün başlangıcı
  const now = new Date();
  const ist = new Date(now.toLocaleString("en-US", { timeZone: "Europe/Istanbul" }));
  return new Date(now.getTime() - (ist.getHours() * 3600 + ist.getMinutes() * 60 + ist.getSeconds()) * 1000);
}

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ yetki?: string }> }) {
  const user = await requirePermission("dashboard.view", "article.create", "column.write");
  const sp = await searchParams;
  const today = startOfToday();
  const todayDate = new Date(new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Istanbul" }));
  const [total, todayCount, videoCount, review, scheduled, pendingComments, dailyVisitors, live, mostRead, mostWatched, byCat, cats, logs, pageViews] = await Promise.all([
    db.article.count({ where: { status: "PUBLISHED" } }),
    db.article.count({ where: { status: "PUBLISHED", publishedAt: { gte: today } } }),
    db.video.count({ where: { status: "PUBLISHED" } }),
    db.article.count({ where: { status: "REVIEW" } }),
    db.article.count({ where: { status: "SCHEDULED" } }),
    db.comment.count({ where: { status: "PENDING" } }),
    db.dailyVisitor.count({ where: { day: todayDate } }),
    db.dailyVisitor.count({ where: { lastSeenAt: { gte: new Date(Date.now() - 5 * 60000) } } }),
    db.article.findMany({ where: { status: "PUBLISHED" }, orderBy: { viewCount: "desc" }, take: 6, select: { id: true, title: true, viewCount: true } }),
    db.video.findMany({ where: { status: "PUBLISHED" }, orderBy: { viewCount: "desc" }, take: 6, select: { id: true, title: true, viewCount: true } }),
    db.article.groupBy({ by: ["categoryId"], where: { status: "PUBLISHED" }, _count: { _all: true } }),
    db.category.findMany({ select: { id: true, name: true } }),
    can(user, "audit.view") ? db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 10, include: { user: { select: { name: true } } } }) : Promise.resolve([]),
    db.dailyVisitor.aggregate({ where: { day: todayDate }, _sum: { pageViews: true } }),
  ]);
  const catName = Object.fromEntries(cats.map((c) => [c.id, c.name]));
  const catStats = byCat.map((c) => ({ name: c.categoryId ? catName[c.categoryId] ?? "?" : "Kategorisiz", n: c._count._all })).sort((a, b) => b.n - a.n);
  const maxCat = Math.max(1, ...catStats.map((c) => c.n));

  const stats = [
    { label: "Toplam haber", value: total },
    { label: "Bugün yayınlanan", value: todayCount },
    { label: "Toplam video", value: videoCount },
    { label: "Günlük ziyaretçi", value: dailyVisitors, sub: `${compactNumber(pageViews._sum.pageViews ?? 0)} sayfa görüntüleme` },
    { label: "Anlık ziyaretçi", value: live, sub: "son 5 dakika" },
    { label: "Onay bekleyen haber", value: review, href: "/admin/haberler?durum=REVIEW" },
    { label: "Planlanmış haber", value: scheduled, href: "/admin/haberler?durum=SCHEDULED" },
    { label: "Onay bekleyen yorum", value: pendingComments, href: "/admin/yorumlar" },
  ];

  return (
    <div>
      {sp.yetki === "yok" && <p className="mb-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">Bu sayfa için yetkiniz bulunmuyor.</p>}
      <PageHeader title={`Hoş geldiniz, ${user.name}`} description={formatDate(new Date())}
        actions={(can(user, "article.create") || can(user, "column.write")) && <LinkButton href="/admin/haberler/yeni">+ Yeni haber</LinkButton>} />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {stats.map((s) => {
          const inner = (
            <>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{s.label}</p>
              <p className="mt-1 text-3xl font-bold text-slate-900">{s.value.toLocaleString("tr-TR")}</p>
              {s.sub && <p className="text-xs text-slate-400">{s.sub}</p>}
            </>
          );
          return s.href ? (
            <Link key={s.label} href={s.href} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:border-blue-300">{inner}</Link>
          ) : (
            <div key={s.label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">{inner}</div>
          );
        })}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card title="En çok okunan haberler">
          <ol className="space-y-2 text-sm">
            {mostRead.map((a, i) => (
              <li key={a.id} className="flex gap-2"><span className="w-5 font-bold text-slate-400">{i + 1}</span>
                <Link href={`/admin/haberler/${a.id}`} className="line-clamp-2 flex-1 hover:text-blue-700">{a.title}</Link>
                <span className="text-slate-500">{compactNumber(a.viewCount)}</span></li>
            ))}
          </ol>
        </Card>
        <Card title="En çok izlenen videolar">
          <ol className="space-y-2 text-sm">
            {mostWatched.map((v, i) => (
              <li key={v.id} className="flex gap-2"><span className="w-5 font-bold text-slate-400">{i + 1}</span>
                <Link href={`/admin/videolar/${v.id}`} className="line-clamp-2 flex-1 hover:text-blue-700">{v.title}</Link>
                <span className="text-slate-500">{compactNumber(v.viewCount)}</span></li>
            ))}
          </ol>
        </Card>
        <Card title="Kategori bazlı içerik">
          <ul className="space-y-2 text-sm">
            {catStats.slice(0, 12).map((c) => (
              <li key={c.name}>
                <div className="flex justify-between"><span>{c.name}</span><span className="text-slate-500">{c.n}</span></div>
                <div className="mt-1 h-1.5 rounded bg-slate-100"><div className="h-1.5 rounded bg-blue-600" style={{ width: `${(c.n / maxCat) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      {can(user, "audit.view") && (
        <Card title="Son kullanıcı aktiviteleri" className="mt-6" actions={<Link href="/admin/islem-kayitlari" className="text-sm text-blue-700">Tümü</Link>}>
          <ul className="divide-y divide-slate-100 text-sm">
            {logs.map((l) => (
              <li key={l.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span><b>{l.user?.name ?? "Sistem"}</b> · {l.summary ?? l.action}</span>
                <span className="text-slate-400">{timeAgo(l.createdAt)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
