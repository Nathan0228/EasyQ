import { useApp } from "@/context/app-context";
import type { MarkdownMedia } from "@/lib/markdown-media";

export function MediaEmbed({ media }: { media: MarkdownMedia }) {
  const { colors, language } = useApp();
  const zh = language === "zh";
  const spotify = media.provider === "spotify";
  const frameSize = spotify ? { height: 352, minWidth: 280 } : { aspectRatio: "16 / 9" };
  const linkLabel = spotify ? (zh ? "在 Spotify 打开" : "Open on Spotify") : media.title;

  return <div style={{ margin: "20px 0", overflowX: spotify ? "auto" : undefined }}>
    {media.embedUrl ? <iframe
      src={media.embedUrl}
      title={spotify ? (zh ? "Spotify 专辑播放器" : "Spotify album player") : media.title}
      loading="lazy"
      allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
      style={{ display: "block", width: "100%", ...frameSize, border: 0, borderRadius: 12, backgroundColor: colors.surfaceSoft }}
    /> : media.file ? <video
      src={media.url}
      controls
      preload="metadata"
      playsInline
      style={{ display: "block", width: "100%", aspectRatio: "16 / 9", borderRadius: 12, backgroundColor: colors.surfaceSoft }}
    /> : null}
    <a href={media.url} target="_blank" rel="noopener noreferrer" style={{ display: "inline-block", marginTop: 8, color: colors.accent, fontSize: 14 }}>
      {linkLabel} ↗ {media.embedUrl || media.file ? "" : zh ? "打开视频" : "Open video"}
    </a>
  </div>;
}
