"use client";
import { createContext, startTransition, useActionState, useContext, useEffect, useRef, type FormEvent, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { btnCls } from "./ui";

const PendingCtx = createContext(false);

/** React 19 form eylemleri gönderimden sonra alanları sıfırlar; hata durumunda kullanıcının yazdıkları kaybolmasın diye gönderimi elle yapıyoruz. */
export function submitWithoutReset(e: FormEvent<HTMLFormElement>, run: (fd: FormData) => void) {
  e.preventDefault();
  const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
  const fd = new FormData(e.currentTarget, submitter);
  startTransition(() => run(fd));
}

export type ActionState = { ok?: boolean; error?: string; message?: string } | null;

export function SubmitButton({ children, variant = "primary", size = "md", name, value, confirm: confirmText }: {
  children: ReactNode; variant?: "primary" | "secondary" | "danger" | "ghost"; size?: "sm" | "md"; name?: string; value?: string; confirm?: string;
}) {
  const { pending: formPending } = useFormStatus();
  const ctxPending = useContext(PendingCtx);
  const pending = formPending || ctxPending;
  return (
    <button
      type="submit" name={name} value={value} disabled={pending} className={btnCls(variant, size)}
      onClick={(e) => { if (confirmText && !window.confirm(confirmText)) e.preventDefault(); }}
    >
      {pending ? "İşleniyor…" : children}
    </button>
  );
}

/** Sunucu işlemi sonucunu (hata/başarı) form altında gösterir. */
export function ActionForm({ action, children, className = "", resetOnSuccess = false, id }: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>; children: ReactNode; className?: string; resetOnSuccess?: boolean; id?: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);
  return (
    <form ref={ref} onSubmit={(e) => submitWithoutReset(e, formAction)} className={className} id={id}>
      <PendingCtx.Provider value={pending}>{children}</PendingCtx.Provider>
      {state?.error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      {state?.ok && <p role="status" className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{state.message || "Kaydedildi."}</p>}
    </form>
  );
}
