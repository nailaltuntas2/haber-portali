import { requireUser } from "@/lib/auth";
import { PageHeader, Card, Field, Input, Textarea } from "@/components/admin/ui";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { ImageField } from "@/components/admin/media-fields";
import { TwoFactorSetup } from "@/components/admin/two-factor-setup";
import { changePasswordAction, disableTwoFactorAction, updateProfileAction } from "../../_actions/auth";

export const metadata = { title: "Profilim" };
export default async function ProfilePage() {
  const u = await requireUser();
  const socials = (u.socials ?? {}) as Record<string, string>;
  return (
    <div>
      <PageHeader title="Profilim" description={`${u.email} · ${u.role.name}`} />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Profil bilgileri">
          <ActionForm action={updateProfileAction} className="space-y-3">
            <Field label="Ad soyad"><Input name="name" defaultValue={u.name} required /></Field>
            <ImageField name="avatarUrl" defaultValue={u.avatarUrl} label="Profil fotoğrafı" />
            <Field label="Unvan / uzmanlık alanı"><Input name="title" defaultValue={u.title ?? ""} /></Field>
            <Field label="Kısa biyografi"><Textarea name="bio" rows={3} defaultValue={u.bio ?? ""} /></Field>
            <div className="grid grid-cols-2 gap-3">
              {["x", "instagram", "facebook", "linkedin", "youtube", "web"].map((k) => (
                <Field key={k} label={k === "web" ? "Web sitesi" : k[0].toUpperCase() + k.slice(1)}><Input name={`social_${k}`} defaultValue={socials[k] ?? ""} /></Field>
              ))}
            </div>
            <SubmitButton>Kaydet</SubmitButton>
          </ActionForm>
        </Card>
        <div className="space-y-6">
          <Card title="Parola değiştir">
            <ActionForm action={changePasswordAction} className="space-y-3" resetOnSuccess>
              <Field label="Mevcut parola"><Input name="current" type="password" autoComplete="current-password" required /></Field>
              <Field label="Yeni parola" hint="En az 10 karakter; büyük/küçük harf, rakam ve sembol."><Input name="next" type="password" autoComplete="new-password" required /></Field>
              <Field label="Yeni parola (tekrar)"><Input name="confirm" type="password" autoComplete="new-password" required /></Field>
              <SubmitButton>Parolayı değiştir</SubmitButton>
            </ActionForm>
          </Card>
          <Card title="İki aşamalı doğrulama">
            {u.twoFactorEnabled ? (
              <ActionForm action={disableTwoFactorAction} className="space-y-3">
                <p className="text-sm text-emerald-700">İki aşamalı doğrulama açık.</p>
                <Field label="Kapatmak için parolanız"><Input name="password" type="password" required /></Field>
                <SubmitButton variant="danger">Kapat</SubmitButton>
              </ActionForm>
            ) : <TwoFactorSetup />}
          </Card>
        </div>
      </div>
    </div>
  );
}
