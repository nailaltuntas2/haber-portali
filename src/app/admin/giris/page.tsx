import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { loginAction } from "../_actions/auth";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { Field, Input } from "@/components/admin/ui";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Yönetim Paneli Girişi", robots: { index: false } };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/admin");
  const s = await getSettings();
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-lg">
        <h1 className="text-xl font-bold text-slate-900">{s.general.siteName}</h1>
        <p className="mb-6 text-sm text-slate-500">Yönetim paneline giriş</p>
        <ActionForm action={loginAction} className="space-y-4">
          <Field label="E-posta"><Input name="email" type="email" autoComplete="username" required /></Field>
          <Field label="Parola"><Input name="password" type="password" autoComplete="current-password" required /></Field>
          <SubmitButton>Giriş yap</SubmitButton>
        </ActionForm>
      </div>
    </main>
  );
}
