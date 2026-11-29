import { Link } from "expo-router";
import { Pressable, View } from "react-native";
import { AppIcon } from "@/components/app-icon";
import { AppText } from "@/components/app-text";
import { ChristmasSnowCap } from "@/components/christmas/scene";
import { useApp } from "@/context/app-context";

export const portalTabs = [
  { href: "/", icon: "home", zh: "首页", en: "Home" },
  { href: "/blog", icon: "book", zh: "博客", en: "Blog" },
  { href: "/tools", icon: "tools", zh: "工具", en: "Tools" },
] as const;

export function PortalTabLinks({ pathname }: { pathname: string }) {
  const { colors, christmas, language } = useApp();
  return portalTabs.map(tab => {
    const selected = pathname === tab.href;
    const color = selected ? colors.accent : colors.secondary;
    return <Link key={tab.href} href={tab.href} asChild>
      <Pressable accessibilityRole="link" accessibilityState={{ selected }}
        style={{ flex: 1, minHeight: 58, alignItems: "center", justifyContent: "center", gap: 3, borderRadius: 23,
          backgroundColor: selected ? colors.surfaceSoft : "transparent" }}>
        <View pointerEvents="none">
          <AppIcon name={tab.icon} size={22} color={color} />
          {christmas && <ChristmasSnowCap />}
          {christmas && selected && <View style={{ position: "absolute", right: -8, top: 4, borderRadius: 3, width: 5, height: 5, backgroundColor: colors.warm }} />}
        </View>
        <AppText style={{ color, fontSize: 11, fontWeight: "600" }}>{tab[language]}</AppText>
      </Pressable>
    </Link>;
  });
}
