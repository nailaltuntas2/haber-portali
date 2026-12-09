"use client";
import { createContext, useActionState, useContext } from "react";
import { submitWithoutReset } from "@/components/admin/forms";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { postCommentAction, subscribeAction, submitVideoAction, type PublicState } from "@/app/(site)/_actions";

const Pending = createContext(false);
function Submit({ children }: { children: React.ReactNode }) {
  const { pending: fp } = useFormStatus();
  const ctx = useContext(Pending);
  const pending = fp || ctx;
  return <button disabled={pending} className="rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60">{pending ? "Gönderiliyor…" : children}</button>;
}
function Msg({ s }: { s: PublicState }) {
  if (!s) return null;
  return <p role="status" className={`rounded-lg px-3 py-2 text-sm ${s.ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>{s.ok ? s.message : s.error}</p>;
}
const input = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20";
const Honeypot = () => <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />;

export function CommentForm({ articleId }: { articleId: string }) {
  const [state, action, pending] = useActionState(postCommentAction, null);
  if (state?.ok) return <Msg s={state} />;
  return (
    <form onSubmit={(e) => submitWithoutReset(e, action)} className="space-y-3"><Pending.Provider value={pending}>
      <input type="hidden" name="articleId" value={articleId} />
      <Honeypot />
      <div className="grid gap-3 sm:grid-cols-2">
        <input name="name" required maxLength={60} placeholder="Adınız" aria-label="Adınız" className={input} />
        <input name="email" type="email" placeholder="E-posta (yayınlanmaz, isteğe bağlı)" aria-label="E-posta" className={input} />
      </div>
      <textarea name="content" required rows={4} maxLength={1500} placeholder="Yorumunuz…" aria-label="Yorumunuz" className={input} />
      <label className="flex items-start gap-2 text-xs text-slate-600">
        <input type="checkbox" name="consent" required className="mt-0.5" />
        <span>Yorumumun yayımlanması ve verilerimin <Link href="/sayfa/kvkk" className="underline">KVKK aydınlatma metni</Link> kapsamında işlenmesini kabul ediyorum. Hakaret, spam ve yasa dışı içerikler yayınlanmaz.</span>
      </label>
      <Msg s={state} />
      <Submit>Yorum gönder</Submit>
    </Pending.Provider></form>
  );
}

export function NewsletterForm({ consentText, dark = false }: { consentText: string; dark?: boolean }) {
  const [state, action, pending] = useActionState(subscribeAction, null);
  if (state?.ok) return <Msg s={state} />;
  return (
    <form onSubmit={(e) => submitWithoutReset(e, action)} className="space-y-2"><Pending.Provider value={pending}>
      <Honeypot />
      <div className="flex flex-col gap-2 sm:flex-row">
        <input name="email" type="email" required placeholder="E-posta adresiniz" aria-label="E-posta adresiniz" className={input} />
        <Submit>Abone ol</Submit>
      </div>
      <label className={`flex items-start gap-2 text-xs ${dark ? "text-white/80" : "text-slate-600"}`}>
        <input type="checkbox" name="consent" required className="mt-0.5" /><span>{consentText}</span>
      </label>
      <Msg s={state} />
    </Pending.Provider></form>
  );
}

export function VideoSubmitForm() {
  const [state, action, pending] = useActionState(submitVideoAction, null);
  if (state?.ok) return <Msg s={state} />;
  return (
    <form onSubmit={(e) => submitWithoutReset(e, action)} className="space-y-3"><Pending.Provider value={pending}>
      <Honeypot />
      <input name="url" required placeholder="Video bağlantısı (YouTube, Vimeo, Instagram, TikTok…)" aria-label="Video bağlantısı" className={input} />
      <input name="title" required maxLength={200} placeholder="Video başlığı" aria-label="Video başlığı" className={input} />
      <textarea name="description" rows={3} placeholder="Kısa açıklama (nerede, ne zaman?)" aria-label="Açıklama" className={input} />
      <div className="grid gap-3 sm:grid-cols-2">
        <input name="name" required placeholder="Adınız" aria-label="Adınız" className={input} />
        <input name="email" type="email" placeholder="E-posta (isteğe bağlı)" aria-label="E-posta" className={input} />
      </div>
      <label className="flex items-start gap-2 text-xs text-slate-600">
        <input type="checkbox" name="rights" required className="mt-0.5" />
        <span>Bu videoyu paylaşma hakkına sahibim. Video, platformun resmi gömme yöntemiyle yayınlanır; indirilmez veya yeniden yüklenmez. <Link href="/sayfa/kvkk" className="underline">KVKK</Link></span>
      </label>
      <Msg s={state} />
      <Submit>Videoyu gönder</Submit>
    </Pending.Provider></form>
  );
}
