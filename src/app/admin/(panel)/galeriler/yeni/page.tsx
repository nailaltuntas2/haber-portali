import { requirePermission } from "@/lib/auth";
import { PageHeader } from "@/components/admin/ui";
import { GalleryForm } from "../gallery-form";

export const metadata = { title: "Galeri oluştur" };
export default async function NewGallery() {
  await requirePermission("gallery.manage");
  return (<div><PageHeader title="Galeri oluştur" /><GalleryForm /></div>);
}
