import Link from "next/link";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { PageHeader, LinkButton, Table, StatusBadge, Badge, Pagination, Input, Select, btnCls } from "@/components/admin/ui";
import { MoveButtons } from "@/components/admin/move-buttons";
import { setVideoStatusAction } from "../../_actions/media";
import { PROVIDER_LABEL } from "@/lib/video";
import { formatDate } from "@/lib/format";
import type { Prisma, VideoStatus } from "@prisma/client";

export const metadata = { title: "Videolar" };
const PER = 30;

/* eslint-disable @next/next/no-img-element */
export default async function VideosAdmin({ searchParams }: { searchParams: Promise<{ q?: string; durum?: string; sayfa?: string }> }) {
  await requirePermission("video.manage");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.sayfa) || 1);
  const where: Prisma.VideoWhereInput = {
    ...(sp.q ? { title: { contains: sp.q, mode: "insensitive" } } : {}),
    ...(sp.durum ? { status: sp.durum as VideoStatus } : {}),
  };
  const [items, total, pending] = await Promise.all([
    db.video.findMany({ where, orderBy: [{ order: "asc" }, { createdAt: "desc" }], skip: (page - 1) * PER, take: PER, include: { category: { select: { name: true } } } }),
    db.video.count({ where }),
    db.video.count({ where: { status: "PENDING" } }),
  ]);
  return (
    <div>
      <PageHeader title="Videolar" description="Video bağlantısı ekleyin, yükleyin, sıralayın ve performansını izleyin." actions={<LinkButton href="/admin/videolar/yeni">+ Video ekle</LinkButton>} />
      {pending > 0 && <Link href="/admin/videolar?durum=PENDING" className="mb-4 block rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">Okuyuculardan gelen {pending} video paylaşımı onay bekliyor →</Link>}
      <form className="mb-4 flex flex-wrap gap-2">
        <Input name="q" defaultValue={sp.q} placeholder="Video ara…" className="!w-64" />
        <Select name="durum" defaultValue={sp.durum ?? ""} className="!w-auto">
          <option value="">Tüm durumlar</option><option value="PUBLISHED">Yayında</option><option value="DRAFT">Taslak</option>
          <option value="PENDING">Onay bekleyen (okuyucu)</option><option value="UNPUBLISHED">Yayından kaldırılan</option>
        </Select>
        <button className={btnCls("secondary")}>Filtrele</button>
      </form>
      <Table head={["Sıra", "", "Video", "Kaynak", "Durum", "İzlenme", "Tarih", ""]} empty={!items.length}>
        {items.map((v) => (
          <tr key={v.id} className="hover:bg-slate-50">
            <td className="px-3 py-2"><MoveButtons model="video" id={v.id} /></td>
            <td className="px-3 py-2">{v.thumbnail && <img src={v.thumbnail} alt="" className="h-12 w-20 rounded object-cover" />}</td>
            <td className="max-w-sm px-3 py-2">
              <Link href={`/admin/videolar/${v.id}`} className="font-medium hover:text-blue-700">{v.title}</Link>
              <div className="text-xs text-slate-500">{v.category?.name}{v.submitterName && ` · Gönderen: ${v.submitterName}`}</div>
              {v.isSample && <Badge>Örnek veri</Badge>}
            </td>
            <td className="px-3 py-2">{PROVIDER_LABEL[v.provider]}</td>
            <td className="px-3 py-2"><StatusBadge status={v.status} /></td>
            <td className="px-3 py-2">{v.viewCount.toLocaleString("tr-TR")}</td>
            <td className="whitespace-nowrap px-3 py-2 text-slate-500">{formatDate(v.publishedAt ?? v.createdAt, false)}</td>
            <td className="px-3 py-2">
              <form action={setVideoStatusAction} className="flex gap-1">
                <input type="hidden" name="id" value={v.id} />
                {v.status !== "PUBLISHED" ? <button name="status" value="PUBLISHED" className={btnCls("secondary", "sm")}>Yayınla</button>
                  : <button name="status" value="UNPUBLISHED" className={btnCls("ghost", "sm")}>Yayından kaldır</button>}
              </form>
            </td>
          </tr>
        ))}
      </Table>
      <Pagination page={page} total={total} perPage={PER} baseHref={(p) => `/admin/videolar?${new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), ...(sp.durum ? { durum: sp.durum } : {}), sayfa: String(p) })}`} />
    </div>
  );
}
