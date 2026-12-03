import { Linking, Pressable, View } from "react-native";
import { AppText } from "@/components/app-text";
import { useApp } from "@/context/app-context";
import type { MarkdownMedia } from "@/lib/markdown-media";

export function MediaEmbed({ media }: { media: MarkdownMedia }) {
  const { colors, language } = useApp();
  const zh = language === "zh";
  const spotify = media.provider === "spotify";
  const action = spotify ? (zh ? "在 Spotify 打开" : "Open on Spotify") : (zh ? "打开视频链接" : "Open video link");
  return <Pressable
    accessibilityRole="link"
    accessibilityLabel={`${action}: ${media.title}`}
    onPress={() => void Linking.openURL(media.url).catch(() => {})}
    className="my-5 rounded-xl border p-5"
    style={{ borderColor: colors.border, backgroundColor: colors.surfaceSoft }}
  >
    <View className="flex-row items-center gap-3">
      <AppText className="text-2xl" style={{ color: colors.accent }}>{spotify ? "♫" : "▶"}</AppText>
      <View className="flex-1">
        <AppText className="text-base font-semibold">{media.title}</AppText>
        <AppText className="mt-1 text-xs" style={{ color: colors.secondary }}>{action}</AppText>
      </View>
      <AppText style={{ color: colors.accent }}>↗</AppText>
    </View>
  </Pressable>;
}
