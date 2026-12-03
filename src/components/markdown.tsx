import { useState } from "react";
import { Image, Linking, Platform, Pressable, View } from "react-native";
import { AppText } from "@/components/app-text";
import { CodeBlock } from "@/components/code-block";
import { ImagePreview, type PreviewImage } from "@/components/image-preview";
import { MathFormula } from "@/components/math-formula";
import { MediaEmbed } from "@/components/media-embed";
import { useApp } from "@/context/app-context";
import { codeFence, inlineParts, readDisplayMath } from "@/lib/markdown-math";
import { readMediaBlock } from "@/lib/markdown-media";

// Markdown stays text and React elements; only the math renderer produces typeset markup.
function Inline({ text }: { text: string }) {
  const { colors } = useApp();
  return <>{inlineParts(text).map((part, i) => {
    if (part.kind === "link") return <AppText key={i} accessibilityRole="link" style={{ color: colors.accent, textDecorationLine: "underline" }} onPress={() => void Linking.openURL(part.href).catch(() => {})}>{part.text}</AppText>;
    if (part.kind === "strong") return <AppText key={i} style={{ fontWeight: "700" }}><Inline text={part.text} /></AppText>;
    if (part.kind === "code") return <AppText key={i} style={{ backgroundColor: colors.surfaceSoft, fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace" }}>{part.text}</AppText>;
    if (part.kind === "math") return <MathFormula key={i} tex={part.tex} source={part.source} />;
    return part.text;
  })}</>;
}
export function Markdown({ content }: { content: string }) {
  const { colors, language, theme } = useApp();
  const [preview, setPreview] = useState<PreviewImage | null>(null);
  const lines = content.replace(/\r/g, "").split("\n");
  const blocks: React.ReactNode[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    const fence = codeFence(line);
    if (fence) {
      const info = line.trimStart().slice(fence.length).trim().split(/\s+/)[0]?.slice(0, 32) || "";
      const code: string[] = [];
      while (++i < lines.length) {
        const closing = lines[i].trim();
        if (closing.length >= fence.length && [...closing].every(char => char === fence[0])) break;
        code.push(lines[i]);
      }
      blocks.push(<CodeBlock key={i} code={code.join("\n")} info={info} />);
      continue;
    }
    const formula = readDisplayMath(lines, i);
    if (formula) {
      blocks.push(<MathFormula key={i} tex={formula.tex} source={formula.source} display />);
      i = formula.end;
      continue;
    }
    const media = readMediaBlock(lines, i);
    if (media) {
      blocks.push(<MediaEmbed key={i} media={media} />);
      i = media.end;
      continue;
    }
    const image = line.match(/^!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)$/);
    if (image) {
      const [, description, url] = image;
      blocks.push(<View key={i} className="my-5">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={description ? `${language === "zh" ? "查看大图" : "View image"}: ${description}` : (language === "zh" ? "查看大图" : "View image")}
          accessibilityHint={language === "zh" ? "打开图片预览" : "Open image preview"}
          onPress={() => setPreview({ url, description })}
          className={`article-image article-image--${theme} ui-pressable rounded-xl`}
        >
          <Image accessible={false} source={{ uri: url }} style={{ width: "100%", aspectRatio: 1.6, borderRadius: 12 }} resizeMode="contain" />
        </Pressable>
        {Boolean(description) && <AppText className="mt-2 text-center text-xs" style={{ color: colors.secondary }}>{description}</AppText>}
      </View>);
      continue;
    }
    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    if (heading) { blocks.push(<AppText key={i} accessibilityRole="header" className="mb-3 mt-8 font-semibold" style={{ fontSize: heading[1].length === 1 ? 28 : heading[1].length === 2 ? 23 : 19, lineHeight: 34 }}><Inline text={heading[2]} /></AppText>); continue; }
    if (/^---+$/.test(line)) { blocks.push(<View key={i} className="my-7 border-t" style={{ borderColor: colors.border }} />); continue; }
    const task = line.match(/^\s{0,3}[-*+]\s+\[([ xX])\]\s+(.+)$/);
    if (task) {
      const checked = task[1].toLowerCase() === "x";
      blocks.push(<View key={i} className="mb-3 flex-row items-start gap-3" accessible accessibilityRole="checkbox" accessibilityState={{ checked }} accessibilityLabel={task[2]}>
        <View className="mt-[7px] h-[18px] w-[18px] items-center justify-center rounded border" style={{ borderColor: checked ? colors.accent : colors.secondary, backgroundColor: checked ? colors.accent : "transparent" }}>
          {checked && <AppText style={{ color: colors.background, fontSize: 13, lineHeight: 16 }}>✓</AppText>}
        </View>
        <AppText selectable className="flex-1 text-base leading-8" style={checked ? { color: colors.secondary, textDecorationLine: "line-through" } : undefined}><Inline text={task[2]} /></AppText>
      </View>);
      continue;
    }
    const quote = line.startsWith("> ");
    const bullet = line.match(/^[-*]\s+(.+)/);
    blocks.push(<AppText key={i} selectable className="mb-3 text-base leading-8" style={quote ? { borderLeftWidth: 3, borderLeftColor: colors.accent, paddingLeft: 18, color: colors.secondary } : undefined}><Inline text={quote ? line.slice(2) : bullet ? "•  " + bullet[1] : line} /></AppText>);
  }
  return <View>{blocks}{preview && <ImagePreview key={preview.url} image={preview} onClose={() => setPreview(null)} />}</View>;
}

