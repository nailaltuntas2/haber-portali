import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { PageHeader, btnCls } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/forms";
import { GalleryForm } from "../gallery-form";
import { deleteGalleryAction } from "../../../_actions/media";

export const metadata = { title: "Galeri düzenle" };
export default async function EditGallery({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ kaydedildi?: string }> }) {
  await requirePermission("gallery.manage");
  const { id } = await params;
  const g = await db.gallery.findUnique({ where: { id }, include: { images: { orderBy: { order: "asc" } } } });
  if (!g) notFound();
  const sp = await searchParams;
  return (
    <div>
      <PageHeader title="Galeri düzenle" actions={<>
        <Link href={`/galeri/${g.slug}`} target="_blank" className={btnCls("secondary")}>Sitede görüntüle ↗</Link>
        <form action={deleteGalleryAction}><input type="hidden" name="id" value={g.id} /><SubmitButton variant="danger" confirm="Galeri silinsin mi?">Sil</SubmitButton></form>
      </>} />
      {sp.kaydedildi && <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">Galeri kaydedildi.</p>}
      <GalleryForm gallery={g} />
    </div>
  );
}
