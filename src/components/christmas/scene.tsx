import { useState } from "react";
import { Image, Pressable, View, useWindowDimensions } from "react-native";
import Cabin from "@/assets/images/chrismas/cabin.svg";
import Garland from "@/assets/images/chrismas/garland.svg";
import Snowbank from "@/assets/images/chrismas/snowbank.svg";
import SnowCap from "@/assets/images/chrismas/snow-cap.svg";
import { AppText } from "@/components/app-text";
import { useApp } from "@/context/app-context";
import { decorativeSvgProps } from "@/lib/decorative-svg";
import { christmasPalette } from "@/themes/christmas";
import { ChristmasSnowfall } from "./snowfall";
import { ChristmasTree } from "./tree";

const portrait = require("../../../public/melogo.png");
const santaHat = require("../../../assets/images/chrismas/chrismashat-sprite.png");
const snowman = require("../../../assets/images/chrismas/snowman-sprite.png");
const gifts = require("../../../assets/images/chrismas/gifts-sprite.png");

export function ChristmasGarland() {
  return (
    <View pointerEvents="none" aria-hidden style={{ height: 34, marginBottom: -7, alignItems: "center", overflow: "hidden" }}>
      <View style={{ width: "100%", maxWidth: 1000 }}>
        <Garland width="100%" height={34} {...decorativeSvgProps} />
      </View>
    </View>
  );
}

export function ChristmasSnowCap() {
  return (
    <View pointerEvents="none" aria-hidden style={{ position: "absolute", left: 0, right: 0, top: -3 }}>
      <SnowCap width="100%" height={10} {...decorativeSvgProps} />
    </View>
  );
}

export function ChristmasPortrait({ size, color }: { size: number; color?: string }) {
  return (
    <View pointerEvents="none" aria-hidden style={{ width: size, height: size * 1.14 }}>
      <Image source={portrait} resizeMode="contain"
        style={{ position: "absolute", top: size * 0.14, width: size, height: size, tintColor: color }} />
      <Image source={santaHat} resizeMode="contain"
        style={{ position: "absolute", width: size * 0.85, height: size * 0.55, top: 0, left: size * 0.13, transform: [{ rotate: "-9deg" }] }} />
    </View>
  );
}

function SnowyGround({ night, height, bleed = 0 }: { night: boolean; height: number; bleed?: number }) {
  return (
    <View pointerEvents="none" aria-hidden style={{ position: "absolute", bottom: 0, left: -bleed, right: -bleed, opacity: night ? 0.58 : 1 }}>
      <Snowbank width="100%" height={height} color={night ? "#C5DAD2" : "#4C8172"} {...decorativeSvgProps} />
    </View>
  );
}

export function ChristmasHero({ title }: { title: string }) {
  const { language, theme } = useApp();
  const { width, fontScale } = useWindowDimensions();
  const night = theme === "dark";
  const colors = christmasPalette[theme];
  const content = Math.min(724, width - 40);
  const size = Math.min(315, content * 0.63);
  const treeSize = Math.min(126, content * 0.29);
  const [greeting, setGreeting] = useState<"snowman" | "gifts" | null>(null);
  const zh = language === "zh";

  return (
    <View style={{ minHeight: Math.max(size * 1.45, 259), paddingBottom: treeSize * 0.93, justifyContent: "flex-start" }}>
      <SnowyGround night={night} height={Math.min(116, content * 0.28)} bleed={width < 640 ? 20 : 0} />
      <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
        <ChristmasPortrait size={size} color={night ? colors.text : undefined} />
        <View style={{ flexShrink: 1, marginRight: 7, marginTop: Math.min(54, content * 0.13), borderWidth: 1, borderRadius: 15,
          backgroundColor: colors.surface, borderColor: colors.border, padding: 10, transform: [{ rotate: "-9deg" }] }}>
          <ChristmasSnowCap />
          <AppText accessibilityRole="header" style={{ color: colors.text, fontSize: fontScale > 1.3 ? 15 : width >= 640 ? 25 : 18, lineHeight: width >= 640 ? 33 : 26, fontWeight: "700" }}>
            {title}
          </AppText>
        </View>
      </View>
      <View pointerEvents="box-none" style={{ position: "absolute", bottom: 18, left: 5, right: Math.min(46, content * 0.08), flexDirection: "row", alignItems: "flex-end" }}>
        <Pressable accessibilityRole="button" accessibilityLabel={zh ? "听听雪人的祝福" : "Get a greeting from the snowman"}
          onPress={() => setGreeting(old => old === "snowman" ? null : "snowman")} hitSlop={5}>
          <Image aria-hidden source={snowman} resizeMode="contain" style={{ width: treeSize * 0.64, height: treeSize * 0.87 }} />
        </Pressable>
        <View style={{ flex: 1 }} pointerEvents="none" />
        <Pressable accessibilityRole="button" accessibilityLabel={zh ? "打开圣诞礼物" : "Open a Christmas gift"}
          onPress={() => setGreeting(old => old === "gifts" ? null : "gifts")} hitSlop={5}>
          <Image aria-hidden source={gifts} resizeMode="contain" style={{ width: treeSize * 0.64, height: treeSize * 0.57 }} />
        </Pressable>
        <ChristmasTree width={treeSize} night={night} />
      </View>
      {greeting && <View pointerEvents="none" style={{ position: "absolute", bottom: treeSize * 0.9, left: 8, maxWidth: "56%", padding: 10,
        backgroundColor: colors.surface, borderRadius: 12, borderWidth: 1, borderColor: colors.border }}>
        <AppText accessibilityLiveRegion="polite" style={{ color: colors.text, fontSize: 12, lineHeight: 18 }}>
          {greeting === "snowman" ? (zh ? "记得保暖，也记得保持好奇。" : "Stay warm, stay curious.")
            : (zh ? "记下今年一件让你觉得幸福的小事吧。" : "Write down one little thing that made you happy this year.")}
        </AppText>
      </View>}
    </View>
  );
}

export function ChristmasLandscape({ tree }: { tree: boolean }) {
  const { theme } = useApp();
  const night = theme === "dark";
  return (
    <View style={{ height: 91, marginTop: 30, marginBottom: -12, justifyContent: "flex-end" }}>
      <SnowyGround night={night} height={72} />
      <View aria-hidden pointerEvents="none" style={{ position: "absolute", left: tree ? 28 : undefined, right: tree ? undefined : 24, bottom: 9, opacity: night ? 0.8 : 1 }}>
        <Cabin width={85} height={70} {...decorativeSvgProps} />
      </View>
      {tree && <View style={{ alignSelf: "flex-end", marginRight: 30, marginBottom: 11 }}>
        <ChristmasTree width={58} night={night} />
      </View>}
    </View>
  );
}

export function ChristmasPreview({ snowfall }: { snowfall: boolean }) {
  const { language } = useApp();
  const zh = language === "zh";
  const [night, setNight] = useState(false);
  const colors = night ? christmasPalette.dark : christmasPalette.light;
  return (
    <View className="mt-6 gap-3">
      <View className="flex-row flex-wrap items-center justify-between gap-2">
        <AppText accessibilityRole="header" className="text-base font-semibold">{zh ? "圣诞主题预览" : "Christmas preview"}</AppText>
        <Pressable accessibilityRole="switch" accessibilityState={{ checked: night }} accessibilityLabel={zh ? "预览夜间效果" : "Preview night mode"}
          className="ui-pressable min-h-11 justify-center px-3" onPress={() => setNight(value => !value)}>
          <AppText className="text-sm">{night ? (zh ? "夜间预览" : "Night preview") : (zh ? "日间预览" : "Day preview")}</AppText>
        </Pressable>
      </View>
      <View style={{ minHeight: 160, borderRadius: 18, overflow: "hidden", backgroundColor: colors.background }}>
        {snowfall && <ChristmasSnowfall height={160} night={night} />}
        <ChristmasGarland />
        <SnowyGround height={68} night={night} />
        <View className="flex-row items-center justify-around" style={{ paddingBottom: 10 }}>
          <ChristmasPortrait size={78} color={night ? colors.text : undefined} />
          <ChristmasTree width={68} night={night} />
        </View>
      </View>
    </View>
  );
}
