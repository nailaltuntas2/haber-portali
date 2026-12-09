"use client";
import { useRef, useState, useTransition } from "react";
import { detectVideoAction } from "@/app/admin/_actions/media";
import { uploadFiles } from "./upload";
import { btnCls } from "./ui";

/* eslint-disable @next/next/no-img-element */
type Detected = { provider: string; providerLabel: string; embedUrl: string | null; thumbnail: string | null; title: string | null; sourceUrl: string };

export function VideoSourceField({ defaultUrl = "", defaultThumb = "", defaultLicense = "" }: { defaultUrl?: string; defaultThumb?: string; defaultLicense?: string }) {
  const [url, setUrl] = useState(defaultUrl);
  const [thumb, setThumb] = useState(defaultThumb);
  const [info, setInfo] = useState<Detected | null>(null);
  const [err, setErr] = useState("");
  const [license, setLicense] = useState(defaultLicense);
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const thumbRef = useRef<HTMLInputElement>(null);

  const detect = (u = url) => start(async () => {
    setErr("");
    const r = await detectVideoAction(u);
    if ("error" in r && r.error) { setInfo(null); setErr(r.error); return; }
    const d = r as Detected;
    setInfo(d);
    if (d.thumbnail && !thumb) setThumb(d.thumbnail);
    const titleInput = document.querySelector<HTMLInputElement>('input[name="title"]');
    if (titleInput && !titleInput.value && d.title) titleInput.value = d.title;
  });

  return (
    <div className="space-y-3">
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-slate-700">Video bağlantısı</span>
        <div className="flex gap-2">
          <input name="sourceUrl" value={url} onChange={(e) => setUrl(e.target.value)} onBlur={() => url && detect()} required
            placeholder="YouTube, Vimeo, Dailymotion, Facebook, Instagram Reels, TikTok bağlantısı ya da iframe kodu"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <button type="button" className={btnCls("secondary")} onClick={() => detect()} disabled={!url || pending}>{pending ? "…" : "Algıla"}</button>
        </div>
        <span className="mt-1 block text-xs text-slate-500">Harici videolar resmi gömme (embed/oEmbed) yöntemiyle gösterilir; indirilmez veya yeniden yüklenmez.</span>
      </label>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-slate-500">ya da lisanslı video dosyası yükleyin (MP4/WebM):</span>
        <button type="button" className={btnCls("secondary", "sm")} disabled={busy} onClick={() => {
          if (!license.trim()) { setErr("Yüklemeden önce lisans / kullanım hakkı bilgisini girin."); return; }
          fileRef.current?.click();
        }}>{busy ? "Yükleniyor…" : "Video yükle"}</button>
        <input ref={fileRef} type="file" accept="video/mp4,video/webm" hidden onChange={async (e) => {
          if (!e.target.files?.length) return;
          setBusy(true); setErr("");
          try { const [f] = await uploadFiles(e.target.files, { allowVideo: "1", licenseNote: license }); setUrl(location.origin + f.url); detect(location.origin + f.url); }
          catch (x) { setErr((x as Error).message); }
          setBusy(false); e.target.value = "";
        }} />
      </div>
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-slate-700">Lisans / kullanım hakkı</span>
        <input name="licenseNote" value={license} onChange={(e) => setLicense(e.target.value)} placeholder="Ör. Kendi çekimimiz / Ajans aboneliği / CC-BY" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
      </label>
      {err && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
      {info && (
        <div className="rounded-lg border border-slate-200 p-3">
          <p className="mb-2 text-sm">Algılanan kaynak: <b>{info.providerLabel}</b></p>
          <div className="aspect-video w-full max-w-xl overflow-hidden rounded bg-black">
            {info.provider === "UPLOAD" ? <video src={info.sourceUrl} controls className="h-full w-full" />
              : info.embedUrl ? <iframe src={info.embedUrl} className="h-full w-full" allowFullScreen title="Önizleme" /> : null}
          </div>
        </div>
      )}
      <div className="flex items-start gap-3">
        <div className="h-24 w-40 shrink-0 overflow-hidden rounded border border-dashed bg-slate-50">{thumb && <img src={thumb} alt="" className="h-full w-full object-cover" />}</div>
        <div className="flex-1 space-y-2">
          <span className="block text-sm font-medium text-slate-700">Kapak görseli</span>
          <input name="thumbnail" value={thumb} onChange={(e) => setThumb(e.target.value)} placeholder="Otomatik ya da https://…" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <button type="button" className={btnCls("secondary", "sm")} onClick={() => thumbRef.current?.click()}>Kapak yükle</button>
          <input ref={thumbRef} type="file" accept="image/*" hidden onChange={async (e) => {
            if (!e.target.files?.length) return;
            try { const [f] = await uploadFiles(e.target.files); setThumb(f.url); } catch (x) { setErr((x as Error).message); }
          }} />
        </div>
      </div>
    </div>
  );
}
