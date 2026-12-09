"use client";
import { useRef, useState } from "react";
import { uploadFiles } from "./upload";
import { btnCls } from "./ui";

/* eslint-disable @next/next/no-img-element */

export function ImageField({ name, defaultValue, label = "Görsel", altName, defaultAlt }: { name: string; defaultValue?: string | null; label?: string; altName?: string; defaultAlt?: string | null }) {
  const [url, setUrl] = useState(defaultValue || "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="space-y-2">
      <span className="block text-sm font-medium text-slate-700">{label}</span>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="flex h-28 w-44 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-dashed border-slate-300 bg-slate-50">
          {url ? <img src={url} alt="" className="h-full w-full object-cover" /> : <span className="text-xs text-slate-400">Görsel yok</span>}
        </div>
        <div className="flex-1 space-y-2">
          <input name={name} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://… veya yükleyin"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          {altName && <input name={altName} defaultValue={defaultAlt || ""} placeholder="Alternatif metin (alt etiketi, SEO ve erişilebilirlik için)" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />}
          <div className="flex gap-2">
            <button type="button" className={btnCls("secondary", "sm")} disabled={busy} onClick={() => ref.current?.click()}>{busy ? "Yükleniyor…" : "Bilgisayardan yükle"}</button>
            {url && <button type="button" className={btnCls("ghost", "sm")} onClick={() => setUrl("")}>Kaldır</button>}
          </div>
          {err && <p className="text-xs text-red-600">{err}</p>}
          <input ref={ref} type="file" accept="image/*" hidden onChange={async (e) => {
            if (!e.target.files?.length) return;
            setBusy(true); setErr("");
            try { const [f] = await uploadFiles(e.target.files); setUrl(f.url); } catch (x) { setErr((x as Error).message); }
            setBusy(false); e.target.value = "";
          }} />
        </div>
      </div>
    </div>
  );
}

export type ImageItem = { url: string; caption?: string | null; alt?: string | null };

/** Çoklu fotoğraf: yükleme, açıklama, sıralama. Değer JSON olarak gizli alana yazılır. */
export function ImageListField({ name, defaultValue = [], label = "Fotoğraflar" }: { name: string; defaultValue?: ImageItem[]; label?: string }) {
  const [items, setItems] = useState<ImageItem[]>(defaultValue);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  const move = (i: number, d: number) => setItems((arr) => {
    const j = i + d; if (j < 0 || j >= arr.length) return arr;
    const c = [...arr]; [c[i], c[j]] = [c[j], c[i]]; return c;
  });
  const update = (i: number, patch: Partial<ImageItem>) => setItems((arr) => arr.map((it, k) => (k === i ? { ...it, ...patch } : it)));
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-700">{label} ({items.length})</span>
        <button type="button" className={btnCls("secondary", "sm")} disabled={busy} onClick={() => ref.current?.click()}>{busy ? "Yükleniyor…" : "Fotoğraf ekle (çoklu)"}</button>
      </div>
      <input type="hidden" name={name} value={JSON.stringify(items)} />
      <input ref={ref} type="file" accept="image/*" multiple hidden onChange={async (e) => {
        if (!e.target.files?.length) return;
        setBusy(true); setErr("");
        try { const fs = await uploadFiles(e.target.files); setItems((arr) => [...arr, ...fs.map((f) => ({ url: f.url, caption: "", alt: "" }))]); } catch (x) { setErr((x as Error).message); }
        setBusy(false); e.target.value = "";
      }} />
      {err && <p className="text-xs text-red-600">{err}</p>}
      <ul className="space-y-2">
        {items.map((it, i) => (
          <li key={it.url + i} className="flex gap-3 rounded-lg border border-slate-200 p-2">
            <img src={it.url} alt="" className="h-16 w-24 shrink-0 rounded object-cover" />
            <div className="flex-1 space-y-1">
              <input value={it.caption || ""} onChange={(e) => update(i, { caption: e.target.value })} placeholder="Fotoğraf açıklaması" className="w-full rounded border border-slate-300 px-2 py-1 text-sm" />
              <input value={it.alt || ""} onChange={(e) => update(i, { alt: e.target.value })} placeholder="Alt etiketi" className="w-full rounded border border-slate-300 px-2 py-1 text-xs" />
            </div>
            <div className="flex flex-col gap-1">
              <button type="button" aria-label="Yukarı" className={btnCls("ghost", "sm")} onClick={() => move(i, -1)}>↑</button>
              <button type="button" aria-label="Aşağı" className={btnCls("ghost", "sm")} onClick={() => move(i, 1)}>↓</button>
              <button type="button" aria-label="Sil" className={btnCls("ghost", "sm")} onClick={() => setItems((a) => a.filter((_, k) => k !== i))}>✕</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
