import { db } from "@/lib/db";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { Card, Field, Input, Textarea, Select, Checkbox } from "@/components/admin/ui";
import { ImageField } from "@/components/admin/media-fields";
import { saveUserAction } from "../../_actions/people";
import type { User } from "@prisma/client";

export async function UserForm({ user }: { user?: User | null }) {
  const roles = await db.role.findMany({ orderBy: { createdAt: "asc" } });
  const socials = (user?.socials ?? {}) as Record<string, string>;
  return (
    <ActionForm action={saveUserAction} className="grid gap-6 xl:grid-cols-2">
      {user && <input type="hidden" name="id" value={user.id} />}
      <Card title="Hesap">
        <div className="space-y-3">
          <Field label="Ad soyad"><Input name="name" defaultValue={user?.name} required /></Field>
          <Field label="E-posta"><Input name="email" type="email" defaultValue={user?.email} required /></Field>
          <Field label="Rol"><Select name="roleId" defaultValue={user?.roleId}>{roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select></Field>
          <Field label={user ? "Yeni parola (değiştirmek için)" : "Parola"} hint="En az 10 karakter; büyük harf, küçük harf, rakam ve sembol içermeli.">
            <Input name="password" type="password" autoComplete="new-password" required={!user} />
          </Field>
          <Checkbox name="isActive" label="Aktif" defaultChecked={user?.isActive ?? true} />
          {user?.twoFactorEnabled && <Checkbox name="reset2fa" label="İki aşamalı doğrulamayı sıfırla (kullanıcı cihazını kaybettiyse)" />}
          <SubmitButton>Kaydet</SubmitButton>
        </div>
      </Card>
      <Card title="Yazar profili">
        <div className="space-y-3">
          <Checkbox name="showAsColumnist" label="Köşe yazarları sayfasında göster" defaultChecked={user?.showAsColumnist} />
          <Field label="Sıra"><Input type="number" name="columnistOrder" defaultValue={user?.columnistOrder ?? 0} /></Field>
          <ImageField name="avatarUrl" defaultValue={user?.avatarUrl} label="Profil fotoğrafı" />
          <Field label="Unvan / uzmanlık alanı"><Input name="title" defaultValue={user?.title ?? ""} /></Field>
          <Field label="Kısa biyografi"><Textarea name="bio" rows={3} defaultValue={user?.bio ?? ""} /></Field>
          <div className="grid grid-cols-2 gap-3">
            {["x", "instagram", "facebook", "linkedin", "youtube", "web"].map((k) => (
              <Field key={k} label={k === "web" ? "Web sitesi" : k[0].toUpperCase() + k.slice(1)}><Input name={`social_${k}`} defaultValue={socials[k] ?? ""} placeholder="https://" /></Field>
            ))}
          </div>
        </div>
      </Card>
    </ActionForm>
  );
}
