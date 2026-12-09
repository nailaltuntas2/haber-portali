import type { VideoProvider } from "@prisma/client";

export type ParsedVideo = {
  provider: VideoProvider;
  providerVideoId: string | null;
  embedUrl: string | null;
  thumbnail: string | null;
  sourceUrl: string;
};

const DIRECT_VIDEO = /\.(mp4|webm|ogg|m3u8)(\?.*)?$/i;

/** Yapıştırılan bağlantıdan (veya iframe kodundan) video kaynağını algılar ve resmi gömme adresini üretir. */
export function parseVideoUrl(input: string): ParsedVideo | null {
  let raw = input.trim();
  const iframe = raw.match(/<iframe[^>]+src=["']([^"']+)["']/i);
  if (iframe) raw = iframe[1];
  if (raw.startsWith("//")) raw = "https:" + raw;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.replace(/^www\.|^m\./, "");
  const src = url.toString();

  // YouTube
  if (host === "youtu.be" || host.endsWith("youtube.com") || host === "youtube-nocookie.com") {
    let id: string | null = null;
    if (host === "youtu.be") id = url.pathname.slice(1).split("/")[0];
    else if (url.searchParams.get("v")) id = url.searchParams.get("v");
    else {
      const m = url.pathname.match(/\/(embed|shorts|live|v)\/([\w-]{6,})/);
      if (m) id = m[2];
    }
    if (id && /^[\w-]{6,20}$/.test(id)) {
      return {
        provider: "YOUTUBE", providerVideoId: id, sourceUrl: src,
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
        thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      };
    }
  }
  // Vimeo
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const m = url.pathname.match(/(\d{5,})/);
    if (m) return { provider: "VIMEO", providerVideoId: m[1], sourceUrl: src, embedUrl: `https://player.vimeo.com/video/${m[1]}`, thumbnail: null };
  }
  // Dailymotion
  if (host === "dailymotion.com" || host === "dai.ly" || host === "geo.dailymotion.com") {
    let id: string | null = null;
    if (host === "dai.ly") id = url.pathname.slice(1);
    else if (url.searchParams.get("video")) id = url.searchParams.get("video");
    else {
      const m = url.pathname.match(/\/video\/([a-zA-Z0-9]+)/);
      if (m) id = m[1];
    }
    if (id) return {
      provider: "DAILYMOTION", providerVideoId: id, sourceUrl: src,
      embedUrl: `https://geo.dailymotion.com/player.html?video=${id}`,
      thumbnail: `https://www.dailymotion.com/thumbnail/video/${id}`,
    };
  }
  // Facebook
  if (host === "facebook.com" || host === "fb.watch") {
    return {
      provider: "FACEBOOK", providerVideoId: null, sourceUrl: src, thumbnail: null,
      embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(src)}&show_text=false`,
    };
  }
  // Instagram
  if (host === "instagram.com") {
    const m = url.pathname.match(/\/(reel|reels|p|tv)\/([\w-]+)/);
    if (m) return { provider: "INSTAGRAM", providerVideoId: m[2], sourceUrl: src, thumbnail: null, embedUrl: `https://www.instagram.com/${m[1] === "reels" ? "reel" : m[1]}/${m[2]}/embed` };
  }
  // TikTok
  if (host === "tiktok.com") {
    const m = url.pathname.match(/\/video\/(\d+)/) || url.pathname.match(/\/(?:embed\/v2|player\/v1)\/(\d+)/);
    if (m) return { provider: "TIKTOK", providerVideoId: m[1], sourceUrl: src, thumbnail: null, embedUrl: `https://www.tiktok.com/player/v1/${m[1]}` };
  }
  // Doğrudan dosya (lisanslı / kendi sunucumuz)
  if (DIRECT_VIDEO.test(url.pathname)) {
    return { provider: "UPLOAD", providerVideoId: null, sourceUrl: src, embedUrl: null, thumbnail: null };
  }
  // Diğer iframe/oEmbed destekli servisler: yalnızca https
  if (url.protocol === "https:") {
    return { provider: "IFRAME", providerVideoId: null, sourceUrl: src, embedUrl: src, thumbnail: null };
  }
  return null;
}

export const PROVIDER_LABEL: Record<VideoProvider, string> = {
  YOUTUBE: "YouTube", VIMEO: "Vimeo", DAILYMOTION: "Dailymotion", FACEBOOK: "Facebook", INSTAGRAM: "Instagram",
  TIKTOK: "TikTok", IFRAME: "Diğer (iframe)", UPLOAD: "Yüklenen dosya",
};

/** Resmi oEmbed uç noktalarından başlık/kapak bilgisini getirir (yalnızca destekleyen servisler). */
export async function fetchOEmbed(p: ParsedVideo): Promise<{ title?: string; thumbnail?: string; author?: string } | null> {
  const endpoints: Partial<Record<VideoProvider, string>> = {
    YOUTUBE: `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(p.sourceUrl)}`,
    VIMEO: `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(p.sourceUrl)}`,
    DAILYMOTION: `https://www.dailymotion.com/services/oembed?url=${encodeURIComponent(`https://www.dailymotion.com/video/${p.providerVideoId}`)}`,
    TIKTOK: `https://www.tiktok.com/oembed?url=${encodeURIComponent(p.sourceUrl)}`,
  };
  const ep = endpoints[p.provider];
  if (!ep) return null;
  try {
    const res = await fetch(ep, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const j = (await res.json()) as { title?: string; thumbnail_url?: string; author_name?: string };
    return { title: j.title, thumbnail: j.thumbnail_url, author: j.author_name };
  } catch {
    return null;
  }
}
