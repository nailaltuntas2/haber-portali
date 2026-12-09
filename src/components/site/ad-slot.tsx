import { getAd, type Ad } from "@/lib/content";
import { AdCode } from "./ad-code";

/* eslint-disable @next/next/no-img-element */
export function AdView({ ad, className = "" }: { ad: Ad; className?: string }) {
  const device = ad.device === "MOBILE" ? "md:hidden" : ad.device === "DESKTOP" ? "hidden md:block" : "";
  return (
    <div className={`${device} ${className}`}>
      <p className="mb-1 text-center text-[10px] uppercase tracking-widest text-slate-400">Reklam</p>
      {ad.type === "IMAGE" && ad.imageUrl ? (
        <a href={`/api/reklam/${ad.id}`} target="_blank" rel="sponsored noopener" className="block">
          <img src={ad.imageUrl} alt={ad.name} className="mx-auto h-auto max-w-full" loading="lazy" />
        </a>
      ) : ad.type === "CODE" && ad.code ? (
        <AdCode html={ad.code} />
      ) : null}
    </div>
  );
}

export async function AdSlot({ placement, categoryId, className = "" }: { placement: string; categoryId?: string | null; className?: string }) {
  const ad = await getAd(placement, categoryId);
  if (!ad || ad.type === "VIDEO") return null;
  return <AdView ad={ad} className={className} />;
}
