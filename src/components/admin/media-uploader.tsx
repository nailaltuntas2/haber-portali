"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { uploadFiles } from "./upload";
import { btnCls } from "./ui";

export function MediaUploader() {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const router = useRouter();
  const handle = async (files: FileList | File[]) => {
    setBusy(true); setMsg("");
    try { const r = await uploadFiles(files); setMsg(`${r.length} dosya yüklendi.`); router.refresh(); }
    catch (e) { setMsg((e as Error).message); }
    setBusy(false);
  };
  return (
    <div onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (e.dataTransfer.files.length) handle(e.dataTransfer.files); }}
      className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-white p-8 text-center">
      <p className="text-sm text-slate-600">Görselleri buraya sürükleyin ya da</p>
      <button type="button" className={btnCls()} disabled={busy} onClick={() => ref.current?.click()}>{busy ? "Yükleniyor…" : "Dosya seçin"}</button>
      <input ref={ref} type="file" multiple accept="image/*" hidden onChange={(e) => e.target.files && handle(e.target.files)} />
      {msg && <p className="text-sm text-slate-700">{msg}</p>}
    </div>
  );
}
