import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { PageHeader, Pagination, Badge } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/forms";
import { MediaUploader } from "@/components/admin/media-uploader";
import { deleteMediaAction } from "../../_actions/media";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Medya kütüphanesi" };
const PER = 48;
/* eslint-disable @next/next/no-img-element */
export default async function MediaPage({ searchParams }: { searchParams: Promise<{ sayfa?: string }> }) {
  await requirePermission("media.upload");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.sayfa) || 1);
  const [items, total] = await Promise.all([
    db.media.findMany({ orderBy: { createdAt: "desc" }, skip: (page - 1) * PER, take: PER, include: { uploadedBy: { select: { name: true } } } }),
    db.media.count(),
  ]);
  return (
    <div>
      <PageHeader title="Medya kütüphanesi" description="Yüklenen görseller güvenlik için yeniden işlenir (WebP, en fazla 2000 px, meta veriler temizlenir)." />
      <MediaUploader />
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        {items.map((m) => (
          <div key={m.id} className="overflow-hidden rounded-lg border border-slate-200 bg-white text-xs">
            <div className="aspect-square bg-slate-100">
              {m.kind === "IMAGE" ? <img src={m.url} alt={m.alt ?? ""} className="h-full w-full object-cover" loading="lazy" /> : <video src={m.url} className="h-full w-full object-cover" />}
            </div>
            <div className="space-y-1 p-2">
              <p className="truncate" title={m.originalName ?? ""}>{m.originalName}</p>
              <p className="text-slate-400">{m.width ? `${m.width}×${m.height} · ` : ""}{Math.round(m.size / 1024)} KB</p>
              <p className="text-slate-400">{m.uploadedBy?.name} · {formatDate(m.createdAt, false)}</p>
              {m.kind === "VIDEO" && <Badge color="violet">Video</Badge>}
              <input readOnly value={m.url} className="w-full rounded border px-1 py-0.5 text-[10px]" aria-label="Dosya adresi" />
              <form action={deleteMediaAction}><input type="hidden" name="id" value={m.id} /><SubmitButton variant="ghost" size="sm" confirm="Dosya silinsin mi? Kullanıldığı içeriklerde görünmez olur.">Sil</SubmitButton></form>
            </div>
          </div>
        ))}
      </div>
      <Pagination page={page} total={total} perPage={PER} baseHref={(p) => `/admin/medya?sayfa=${p}`} />
    </div>
  );
}
