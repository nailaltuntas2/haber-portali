import { headers } from "next/headers";
import { createHash } from "crypto";

export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] || h.get("x-real-ip") || "0.0.0.0").trim();
}

export async function userAgent(): Promise<string> {
  return ((await headers()).get("user-agent") || "").slice(0, 300);
}

/** KVKK: IP adresleri açık saklanmaz, günlük tuzla özetlenir. */
export function hashIp(ip: string, salt = new Date().toISOString().slice(0, 10)): string {
  return createHash("sha256").update(`${ip}|${salt}|${process.env.SESSION_SECRET}`).digest("hex").slice(0, 32);
}
