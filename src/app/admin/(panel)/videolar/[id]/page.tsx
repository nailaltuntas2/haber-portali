import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { PageHeader, btnCls } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/forms";
import { VideoForm } from "../video-form";
import { deleteVideoAction } from "../../../_actions/media";

export const metadata = { title: "Video düzenle" };
export default async function EditVideo({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ kaydedildi?: string }> }) {
  await requirePermission("video.manage");
  const { id } = await params;
  const video = await db.video.findUnique({ where: { id } });
  if (!video) notFound();
  const sp = await searchParams;
  return (
    <div>
      <PageHeader title="Video düzenle" actions={<>
        <Link href={`/video/${video.slug}`} target="_blank" className={btnCls("secondary")}>Sitede görüntüle ↗</Link>
        <form action={deleteVideoAction}><input type="hidden" name="id" value={video.id} /><SubmitButton variant="danger" confirm="Video silinsin mi?">Sil</SubmitButton></form>
      </>} />
      {sp.kaydedildi && <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">Video kaydedildi.</p>}
      <VideoForm video={video} />
    </div>
  );
}
