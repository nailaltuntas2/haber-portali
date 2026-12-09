"use client";
import { useState, useTransition } from "react";
import { startTwoFactorSetup, confirmTwoFactorAction } from "@/app/admin/_actions/auth";
import { ActionForm, SubmitButton } from "./forms";
import { btnCls } from "./ui";

/* eslint-disable @next/next/no-img-element */
export function TwoFactorSetup() {
  const [data, setData] = useState<{ secret: string; qr: string } | null>(null);
  const [pending, start] = useTransition();
  if (!data) {
    return (
      <div className="space-y-3 text-sm">
        <p>Google Authenticator, Microsoft Authenticator veya benzeri bir uygulama ile hesabınızı koruyun.</p>
        <button className={btnCls()} disabled={pending} onClick={() => start(async () => setData(await startTwoFactorSetup()))}>Kurulumu başlat</button>
      </div>
    );
  }
  return (
    <div className="space-y-3 text-sm">
      <p>1. Uygulamanızla QR kodu tarayın:</p>
      <img src={data.qr} alt="2FA QR kodu" className="h-44 w-44" />
      <p className="text-xs text-slate-500">ya da anahtarı elle girin: <code className="break-all">{data.secret}</code></p>
      <p>2. Uygulamadaki 6 haneli kodu girin:</p>
      <ActionForm action={confirmTwoFactorAction} className="flex gap-2">
        <input name="code" inputMode="numeric" required className="w-32 rounded-lg border border-slate-300 px-3 py-2" />
        <SubmitButton>Etkinleştir</SubmitButton>
      </ActionForm>
    </div>
  );
}
