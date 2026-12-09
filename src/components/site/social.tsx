import type { Settings } from "@/lib/settings";

const ICONS: Record<string, { label: string; path: string }> = {
  facebook: { label: "Facebook", path: "M14 8h3V4h-3c-2.8 0-4 1.8-4 4.3V10H7v4h3v8h4v-8h3l1-4h-4V8.5c0-.4.2-.5.6-.5Z" },
  x: { label: "X", path: "M17.5 3h3.1l-6.8 7.8L22 21h-6.3l-4.9-6.4L5.2 21H2.1l7.3-8.3L1.8 3h6.4l4.4 5.9L17.5 3Zm-1.1 16.2h1.7L7.7 4.7H5.9l10.5 14.5Z" },
  instagram: { label: "Instagram", path: "M12 7.3A4.7 4.7 0 1 0 12 16.7 4.7 4.7 0 0 0 12 7.3Zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6Zm6-7.9a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0ZM21 8c-.1-1.6-.4-3-1.6-4.2C18.2 2.6 16.8 2.2 15.2 2.1H8.8C7.2 2.2 5.8 2.6 4.6 3.8 3.4 5 3 6.4 2.9 8v8c.1 1.6.5 3 1.7 4.2 1.2 1.2 2.6 1.6 4.2 1.7h6.4c1.6-.1 3-.5 4.2-1.7 1.2-1.2 1.5-2.6 1.6-4.2V8Z" },
  youtube: { label: "YouTube", path: "M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12 31 31 0 0 0 1 16.8a3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1c.4-1.6.5-3.2.5-4.8s-.1-3.2-.5-4.8ZM9.7 15V9l5.8 3-5.8 3Z" },
  linkedin: { label: "LinkedIn", path: "M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9h4v12H3V9Zm7 0h3.8v1.7h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6.1V21h-4v-5.5c0-1.3 0-3-1.8-3s-2.1 1.4-2.1 2.9V21h-4V9Z" },
  tiktok: { label: "TikTok", path: "M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.7a5.8 5.8 0 1 0 5 5.7V9.1a7.4 7.4 0 0 0 4.3 1.4V7.4a4.3 4.3 0 0 1-3.3-1.6Z" },
  telegram: { label: "Telegram", path: "M21.9 4.3 18.7 19.6c-.2 1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.4-5 9-8.2c.4-.4-.1-.6-.6-.2L6.3 13.2l-4.8-1.5c-1-.3-1.1-1 .2-1.5L20.5 3c.9-.3 1.6.2 1.4 1.3Z" },
  whatsappChannel: { label: "WhatsApp", path: "M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.1.1.3 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.7-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.3Z" },
};

export function SocialIcons({ social, size = "md", dark = false }: { social: Settings["social"]; size?: "sm" | "md"; dark?: boolean }) {
  const entries = Object.entries(social).filter(([k, v]) => v && ICONS[k]);
  if (!entries.length) return null;
  const px = size === "sm" ? 14 : 20;
  return (
    <div className="flex items-center gap-3">
      {entries.map(([k, url]) => (
        <a key={k} href={url} target="_blank" rel="noopener noreferrer me" aria-label={ICONS[k].label} className={dark ? "text-white/80 hover:text-white" : "text-slate-500 hover:text-brand"}>
          <svg width={px} height={px} viewBox="0 0 24 24" fill="currentColor"><path d={ICONS[k].path} /></svg>
        </a>
      ))}
    </div>
  );
}
