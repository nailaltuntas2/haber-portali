import { requirePermission } from "@/lib/auth";
import { PageHeader } from "@/components/admin/ui";
import { VideoForm } from "../video-form";

export const metadata = { title: "Video ekle" };
export default async function NewVideo() {
  await requirePermission("video.manage");
  return (<div><PageHeader title="Video ekle" /><VideoForm /></div>);
}
