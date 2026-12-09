"use client";
import { useEffect, useRef, useState } from "react";

type Preroll = { videoUrl: string; linkUrl: string | null; skipAfter: number; id: string } | null;

/** Harici videolar resmi gömme (iframe) ile, yüklenen videolar HTML5 oynatıcı ile oynatılır.
 *  Video öncesi reklam yalnızca kendi barındırdığımız videolarda kullanılır (platform koşulları gereği). */
export function VideoPlayer({ provider, embedUrl, src, title, poster, preroll }: { provider: string; embedUrl: string | null; src: string; title: string; poster?: string | null; preroll?: Preroll }) {
  const [adDone, setAdDone] = useState(!preroll);
  const [left, setLeft] = useState(preroll?.skipAfter ?? 0);
  const main = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (adDone || !preroll) return;
    const t = setInterval(() => setLeft((x) => Math.max(0, x - 1)), 1000);
    return () => clearInterval(t);
  }, [adDone, preroll]);
  useEffect(() => { if (adDone && preroll) main.current?.play().catch(() => {}); }, [adDone, preroll]);

  if (provider !== "UPLOAD") {
    const vertical = provider === "TIKTOK" || provider === "INSTAGRAM";
    return (
      <div className={`overflow-hidden rounded-[var(--radius)] bg-black ${vertical ? "mx-auto aspect-[9/16] max-h-[80vh] max-w-sm" : "aspect-video w-full"}`}>
        <iframe src={embedUrl || src} title={title} className="h-full w-full" loading="lazy" referrerPolicy="strict-origin-when-cross-origin"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen />
      </div>
    );
  }
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-[var(--radius)] bg-black">
      {!adDone && preroll ? (
        <>
          <video src={preroll.videoUrl} autoPlay muted playsInline className="h-full w-full" onEnded={() => setAdDone(true)} onClick={() => preroll.linkUrl && window.open(`/api/reklam/${preroll.id}`, "_blank")} />
          <span className="absolute left-2 top-2 rounded bg-black/70 px-2 py-0.5 text-xs text-white">Reklam</span>
          <button disabled={left > 0} onClick={() => setAdDone(true)} className="absolute bottom-4 right-0 bg-black/80 px-4 py-2 text-sm text-white disabled:opacity-80">
            {left > 0 ? `${left} sn sonra geçebilirsiniz` : "Reklamı geç ›"}
          </button>
        </>
      ) : (
        <video ref={main} src={src} poster={poster || undefined} controls playsInline preload="metadata" className="h-full w-full" title={title} />
      )}
    </div>
  );
}
