import { requirePermission } from "@/lib/auth";
import { PageHeader } from "@/components/admin/ui";
import { UserForm } from "../user-form";

export const metadata = { title: "Kullanıcı ekle" };
export default async function NewUser() {
  await requirePermission("user.manage");
  return (<div><PageHeader title="Kullanıcı ekle" /><UserForm /></div>);
}
