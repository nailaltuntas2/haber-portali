import Link from "next/link";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { PageHeader, LinkButton, Badge } from "@/components/admin/ui";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Foto galeriler" };
/* eslint-disable @next/next/no-img-element */
export default async function GalleriesAdmin() {
  await requirePermission("gallery.manage");
  const items = await db.gallery.findMany({ orderBy: { createdAt: "desc" }, include: { _count: { select: { images: true } } } });
  return (
    <div>
      <PageHeader title="Foto galeriler" actions={<LinkButton href="/admin/galeriler/yeni">+ Galeri oluştur</LinkButton>} />
      {!items.length && <p className="text-sm text-slate-500">Henüz galeri yok.</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((g) => (
          <Link key={g.id} href={`/admin/galeriler/${g.id}`} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm hover:border-blue-300">
            <div className="aspect-video bg-slate-100">{g.coverImage && <img src={g.coverImage} alt="" className="h-full w-full object-cover" />}</div>
            <div className="space-y-1 p-3">
              <p className="line-clamp-2 font-medium">{g.title}</p>
              <p className="text-xs text-slate-500">{g._count.images} fotoğraf · {formatDate(g.createdAt, false)}</p>
              <div className="flex gap-1">{g.isPublished ? <Badge color="green">Yayında</Badge> : <Badge>Taslak</Badge>}{g.isSample && <Badge>Örnek veri</Badge>}</div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
