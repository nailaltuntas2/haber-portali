"use client";
import { useEffect } from "react";

/** Okunma / izlenme sayacı ve günlük ziyaretçi istatistiği (çerezsiz, anonim). */
export function ViewTracker({ type, id }: { type?: "article" | "video" | "gallery"; id?: string }) {
  useEffect(() => {
    const body = JSON.stringify({ type, id, path: location.pathname });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
    else fetch("/api/track", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
  }, [type, id]);
  return null;
}
