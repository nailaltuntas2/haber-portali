"use client";
import { useState } from "react";

export function ShareButtons({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  const links = [
    { label: "WhatsApp", href: `https://wa.me/?text=${t}%20${u}`, bg: "bg-[#25D366]" },
    { label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${u}`, bg: "bg-[#1877F2]" },
    { label: "X", href: `https://x.com/intent/post?url=${u}&text=${t}`, bg: "bg-black" },
    { label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`, bg: "bg-[#0A66C2]" },
    { label: "E-posta", href: `mailto:?subject=${t}&body=${u}`, bg: "bg-slate-600" },
  ];
  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Paylaş">
      {typeof navigator !== "undefined" && "share" in navigator && (
        <button onClick={() => navigator.share({ title, url }).catch(() => {})} className="rounded-full bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white md:hidden">Paylaş</button>
      )}
      {links.map((l) => (
        <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className={`${l.bg} rounded-full px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90`}>{l.label}</a>
      ))}
      <button onClick={() => { navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
        className="rounded-full border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">{copied ? "Kopyalandı ✓" : "Bağlantıyı kopyala"}</button>
    </div>
  );
}
