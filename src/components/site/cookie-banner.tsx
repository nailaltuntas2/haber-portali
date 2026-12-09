"use client";
/* eslint-disable react-hooks/set-state-in-effect -- localStorage / yol değişimi yalnızca istemcide, bağlandıktan sonra okunur */
import Link from "next/link";
import { useEffect, useState } from "react";

export function CookieBanner({ text, policyUrl }: { text: string; policyUrl: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => { setShow(!localStorage.getItem("hp_cookie_consent")); }, []);
  if (!show) return null;
  const decide = (v: "all" | "necessary") => {
    localStorage.setItem("hp_cookie_consent", v);
    // GA4 rıza modu güncellemesi
    const w = window as unknown as { gtag?: (...a: unknown[]) => void };
    w.gtag?.("consent", "update", { analytics_storage: v === "all" ? "granted" : "denied", ad_storage: v === "all" ? "granted" : "denied", ad_user_data: v === "all" ? "granted" : "denied", ad_personalization: v === "all" ? "granted" : "denied" });
    setShow(false);
  };
  return (
    <div role="dialog" aria-label="Çerez bildirimi" className="fixed inset-x-2 bottom-20 z-50 mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-4 text-sm shadow-2xl md:bottom-4">
      <p className="text-slate-700">{text} <Link href={policyUrl} className="font-semibold text-brand underline">Çerez politikası</Link></p>
      <div className="mt-3 flex flex-wrap justify-end gap-2">
        <button onClick={() => decide("necessary")} className="rounded-lg border border-slate-300 px-4 py-2 font-medium">Yalnızca zorunlu</button>
        <button onClick={() => decide("all")} className="rounded-lg bg-brand px-4 py-2 font-medium text-white">Tümünü kabul et</button>
      </div>
    </div>
  );
}
