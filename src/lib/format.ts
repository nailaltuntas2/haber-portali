const TZ = "Europe/Istanbul";

export function formatDate(d: Date | string | null | undefined, withTime = true): string {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  return new Intl.DateTimeFormat("tr-TR", {
    timeZone: TZ,
    day: "numeric",
    month: "long",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(date);
}

export function formatTime(d: Date | string | null | undefined): string {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  return new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(date);
}

export function timeAgo(d: Date | string | null | undefined): string {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  const s = Math.floor((Date.now() - date.getTime()) / 1000);
  if (s < 60) return "az önce";
  if (s < 3600) return `${Math.floor(s / 60)} dk önce`;
  if (s < 86400) return `${Math.floor(s / 3600)} saat önce`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} gün önce`;
  return formatDate(date, false);
}

/** datetime-local input değeri (İstanbul saati) */
export function toLocalInput(d: Date | null | undefined): string {
  if (!d) return "";
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  }).format(d);
  return parts.replace(" ", "T");
}

/** datetime-local değerini İstanbul saati kabul ederek Date'e çevirir (UTC+3, yaz saati yok). */
export function fromLocalInput(v: string | null | undefined): Date | null {
  if (!v) return null;
  const d = new Date(`${v}:00+03:00`);
  return isNaN(d.getTime()) ? null : d;
}

export function compactNumber(n: number): string {
  return new Intl.NumberFormat("tr-TR", { notation: "compact" }).format(n);
}
