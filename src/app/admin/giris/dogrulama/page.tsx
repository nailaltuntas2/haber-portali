import { redirect } from "next/navigation";
import { getPendingSession, getCurrentUser } from "@/lib/auth";
import { verifyTwoFactorAction, logoutAction } from "../../_actions/auth";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { Field, Input, btnCls } from "@/components/admin/ui";

export const metadata = { title: "İki aşamalı doğrulama", robots: { index: false } };

export default async function TwoFactorPage() {
  if (await getCurrentUser()) redirect("/admin");
  if (!(await getPendingSession())) redirect("/admin/giris");
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-lg">
        <h1 className="text-xl font-bold">İki aşamalı doğrulama</h1>
        <p className="mb-6 text-sm text-slate-500">Doğrulama uygulamanızdaki 6 haneli kodu girin.</p>
        <ActionForm action={verifyTwoFactorAction} className="space-y-4">
          <Field label="Kod"><Input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" required autoFocus /></Field>
          <SubmitButton>Doğrula</SubmitButton>
        </ActionForm>
        <form action={logoutAction} className="mt-4"><button className={btnCls("ghost", "sm")}>Vazgeç</button></form>
      </div>
    </main>
  );
}
