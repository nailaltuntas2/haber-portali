"use client";
/* eslint-disable react-hooks/refs -- araç çubuğu işlevleri yalnızca tıklamada ref kullanır */
import { useEffect, useRef, useState } from "react";
import { uploadFiles } from "./upload";

// Hafif zengin metin editörü. Kaydedilen HTML sunucuda ayrıca temizlenir (XSS koruması).
export function RichEditor({ name, defaultValue = "" }: { name: string; defaultValue?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [html, setHtml] = useState(defaultValue);
  const [source, setSource] = useState(false);
  const [words, setWords] = useState(0);

  useEffect(() => {
    if (ref.current && !source) ref.current.innerHTML = html;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source]);

  const sync = () => {
    const h = ref.current?.innerHTML ?? "";
    setHtml(h);
    setWords((ref.current?.innerText || "").trim().split(/\s+/).filter(Boolean).length);
  };
  useEffect(() => { sync(); }, []);
  const exec = (cmd: string, val?: string) => {
    ref.current?.focus();
    document.execCommand(cmd, false, val);
    sync();
  };
  const tools: [string, string, () => void][] = [
    ["K", "Kalın", () => exec("bold")],
    ["İ", "İtalik", () => exec("italic")],
    ["A̲", "Altı çizili", () => exec("underline")],
    ["H2", "Ara başlık", () => exec("formatBlock", "<h2>")],
    ["H3", "Küçük başlık", () => exec("formatBlock", "<h3>")],
    ["¶", "Paragraf", () => exec("formatBlock", "<p>")],
    ["❝", "Alıntı", () => exec("formatBlock", "<blockquote>")],
    ["•", "Madde işaretli liste", () => exec("insertUnorderedList")],
    ["1.", "Numaralı liste", () => exec("insertOrderedList")],
    ["🔗", "Bağlantı", () => { const u = prompt("Bağlantı adresi (https://…)"); if (u && /^(https?:|mailto:|\/)/.test(u)) exec("createLink", u); }],
    ["⛓̸", "Bağlantıyı kaldır", () => exec("unlink")],
    ["🖼", "Görsel ekle", () => fileRef.current?.click()],
    ["▶", "Video göm (YouTube, Vimeo…)", () => {
      const u = prompt("Video bağlantısı");
      if (!u) return;
      const yt = u.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{6,20})/);
      const vm = u.match(/vimeo\.com\/(?:video\/)?(\d+)/);
      const src = yt ? `https://www.youtube-nocookie.com/embed/${yt[1]}` : vm ? `https://player.vimeo.com/video/${vm[1]}` : null;
      if (!src) return alert("Bu bağlantı türü editöre gömülemiyor. Haberin 'Video bağlantısı' alanını kullanın.");
      exec("insertHTML", `<div class="video-embed"><iframe src="${src}" allowfullscreen loading="lazy" title="Video"></iframe></div><p></p>`);
    }],
    ["―", "Ayraç", () => exec("insertHorizontalRule")],
    ["⌫", "Biçimi temizle", () => exec("removeFormat")],
  ];

  return (
    <div className="rounded-lg border border-slate-300 bg-white">
      <div className="sticky top-0 z-10 flex flex-wrap gap-1 border-b border-slate-200 bg-slate-50 p-1.5">
        {!source && tools.map(([label, title, fn]) => (
          <button key={title} type="button" title={title} aria-label={title} onMouseDown={(e) => e.preventDefault()} onClick={fn}
            className="min-w-8 rounded px-2 py-1 text-sm font-semibold text-slate-700 hover:bg-white hover:shadow-sm">{label}</button>
        ))}
        <button type="button" onClick={() => { if (!source) sync(); setSource(!source); }} className="ml-auto rounded px-2 py-1 text-xs font-medium text-slate-600 hover:bg-white">
          {source ? "Görsel düzenleyici" : "HTML kaynağı"}
        </button>
      </div>
      {source ? (
        <textarea value={html} onChange={(e) => setHtml(e.target.value)} className="min-h-[420px] w-full p-3 font-mono text-xs outline-none" />
      ) : (
        <div ref={ref} contentEditable suppressContentEditableWarning onInput={sync} onBlur={sync}
          className="prose-article min-h-[420px] p-4 outline-none" />
      )}
      <input type="hidden" name={name} value={html} />
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={async (e) => {
        if (!e.target.files?.length) return;
        try {
          const [f] = await uploadFiles(e.target.files);
          const alt = prompt("Görsel açıklaması (alt etiketi)") || "";
          exec("insertHTML", `<figure><img src="${f.url}" alt="${alt.replace(/"/g, "&quot;")}" />${alt ? `<figcaption>${alt.replace(/</g, "&lt;")}</figcaption>` : ""}</figure><p></p>`);
        } catch (x) { alert((x as Error).message); }
        e.target.value = "";
      }} />
      <div className="border-t border-slate-100 px-3 py-1 text-right text-xs text-slate-400">{words} kelime</div>
    </div>
  );
}
