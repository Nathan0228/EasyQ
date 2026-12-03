type MediaSource = {
  url: string;
  embedUrl?: string;
  file?: boolean;
  provider?: "spotify";
};

export type MarkdownMedia = MediaSource & { title: string };

function mediaSource(raw: string): MediaSource | undefined {
  try {
    const source = raw.replace(/&amp;/g, "&");
    const url = new URL(source.startsWith("//") ? `https:${source}` : source);
    if (url.protocol !== "https:" && url.protocol !== "http:") return;
    const host = url.hostname.toLowerCase();
    const path = url.pathname;
    const album = host === "open.spotify.com" && path.match(/^\/(?:intl-[a-z-]+\/)?(?:embed\/)?album\/([A-Za-z0-9]{22})\/?$/i)?.[1];
    if (album) {
      const albumPath = `/album/${album}`;
      const player = new URL(`https://open.spotify.com/embed${albumPath}`);
      if (url.searchParams.get("theme") === "0") player.searchParams.set("theme", "0");
      return { url: `https://open.spotify.com${albumPath}`, embedUrl: player.href, provider: "spotify" };
    }
    const youtubeId = host === "youtu.be" ? path.split("/")[1]
      : /^(?:www\.|m\.)?youtube\.com$/.test(host) || host === "www.youtube-nocookie.com"
        ? url.searchParams.get("v") || path.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1]
        : undefined;
    if (youtubeId && /^[\w-]{11}$/.test(youtubeId)) {
      return { url: url.href, embedUrl: `https://www.youtube-nocookie.com/embed/${youtubeId}` };
    }
    if (host === "vimeo.com" || host === "www.vimeo.com" || host === "player.vimeo.com") {
      const id = path.match(/\/(?:video\/)?(\d+)(?:\/|$)/)?.[1];
      if (id) return { url: url.href, embedUrl: `https://player.vimeo.com/video/${id}` };
    }
    if (host === "www.bilibili.com" || host === "bilibili.com" || host === "player.bilibili.com") {
      const bvid = path.match(/\/video\/(BV[\w]+)/i)?.[1] || url.searchParams.get("bvid");
      if (bvid && /^BV[\w]+$/i.test(bvid)) {
        const page = url.searchParams.get("p") || url.searchParams.get("page");
        const params = new URLSearchParams({ bvid, autoplay: "0" });
        if (page && /^\d+$/.test(page)) params.set("p", page);
        return { url: url.href, embedUrl: `https://player.bilibili.com/player.html?${params}` };
      }
    }
    if (/\.(?:mp4|webm|ogg)$/i.test(path)) return { url: url.href, file: true };
    return { url: url.href };
  } catch {
    return;
  }
}

function defaultTitle(source: MediaSource) {
  return source.provider === "spotify" ? "Spotify" : "Video";
}

function iframeMedia(attributes: string): MarkdownMedia | undefined {
  const src = attributes.match(/(?:^|\s)src\s*=\s*(["'])(.*?)\1/i)?.[2];
  const source = src ? mediaSource(src) : undefined;
  if (source) return { ...source, title: defaultTitle(source) };
}

function readMediaLine(line: string): MarkdownMedia | undefined {
  const trimmed = line.trim();
  const iframe = trimmed.match(/^<iframe\b([^>]*)>(?:\s*<\/iframe>)?\s*$/i);
  if (iframe) return iframeMedia(iframe[1]);
  if (/^https?:\/\/\S+$/.test(trimmed)) {
    const source = mediaSource(trimmed);
    return source && (source.embedUrl || source.file) ? { ...source, title: defaultTitle(source) } : undefined;
  }
  const link = trimmed.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
  if (!link) return;
  const source = mediaSource(link[2]);
  if (!source) return;
  const explicit = /^(?:视频|video)\s*[:：]\s*/i.test(link[1]);
  if (!explicit && !source.embedUrl && !source.file) return;
  return { ...source, title: link[1].replace(/^(?:视频|video)\s*[:：]\s*/i, "") || defaultTitle(source) };
}

export function readMediaBlock(lines: string[], start: number): (MarkdownMedia & { end: number }) | undefined {
  if (/^\s*<iframe\b/i.test(lines[start])) {
    const html = lines.slice(start, start + 24).join("\n").trimStart();
    const iframe = html.match(/^<iframe\b([^<>]*)>\s*<\/iframe>[ \t]*(?=\n|$)/i);
    if (iframe) {
      const media = iframeMedia(iframe[1]);
      if (media) return { ...media, end: start + iframe[0].split("\n").length - 1 };
    }
  }
  const media = readMediaLine(lines[start]);
  if (media) return { ...media, end: start };
}
