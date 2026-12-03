import { Stack, usePathname } from "expo-router";
import { NativeTabs } from "expo-router/native-tabs";
import { Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChristmasSnowCap } from "@/components/christmas/scene";
import { portalTabs, PortalTabLinks } from "@/components/portal-tab-links";
import { useApp } from "@/context/app-context";

export default function MainTabsLayout() {
  const { christmas, colors, language, alternatePalette, theme } = useApp();

  if (Platform.OS !== "ios") {
    return <View style={{ flex: 1 }}>
      <Stack screenOptions={{ headerShown: false, animation: "fade" }} />
      <AndroidChristmasTabs />
    </View>;
  }

  return (
    <NativeTabs
      tintColor={colors.accent}
      iconColor={{ default: colors.secondary, selected: christmas ? colors.warm : colors.accent }}
      backgroundColor={christmas || alternatePalette ? colors.surface : undefined}
      labelStyle={{
        default: { color: colors.secondary },
        selected: { color: colors.accent },
      }}
      blurEffect={
        theme === "dark"
          ? "systemUltraThinMaterialDark"
          : "systemUltraThinMaterialLight"
      }
      disableTransparentOnScrollEdge
      minimizeBehavior="never"
    >
      <NativeTabs.Trigger
        name="index"
        contentStyle={{ backgroundColor: colors.background }}
      >
        {christmas ? <NativeTabs.Trigger.Icon src={require("../../../assets/images/chrismas/tab-home.png")} renderingMode="template" /> : <NativeTabs.Trigger.Icon
          sf={{ default: "house", selected: "house.fill" }}
        />}
        <NativeTabs.Trigger.Label>
          {language === "zh" ? "首页" : "Home"}
        </NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger
        name="blog"
        contentStyle={{ backgroundColor: colors.background }}
      >
        {christmas ? <NativeTabs.Trigger.Icon src={require("../../../assets/images/chrismas/tab-book.png")} renderingMode="template" /> : <NativeTabs.Trigger.Icon
          sf={{ default: "book", selected: "book.fill" }}
        />}
        <NativeTabs.Trigger.Label>
          {language === "zh" ? "博客" : "Blog"}
        </NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger
        name="tools"
        contentStyle={{ backgroundColor: colors.background }}
      >
        {christmas ? <NativeTabs.Trigger.Icon src={require("../../../assets/images/chrismas/tab-tools.png")} renderingMode="template" /> : <NativeTabs.Trigger.Icon
          sf={{ default: "square.grid.2x2", selected: "square.grid.2x2.fill" }}
        />}
        <NativeTabs.Trigger.Label>
          {language === "zh" ? "工具" : "Tools"}
        </NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

function AndroidChristmasTabs() {
  const { christmas, colors, language } = useApp();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  if (!christmas || !portalTabs.some(tab => tab.href === pathname)) return null;
  return <View accessibilityRole="navigation" accessibilityLabel={language === "zh" ? "主导航" : "Main navigation"}
    style={{ backgroundColor: colors.background, paddingHorizontal: 14, paddingTop: 4, paddingBottom: Math.max(8, insets.bottom) }}>
    <View style={{ flexDirection: "row", padding: 4, backgroundColor: colors.surface, borderRadius: 26,
      borderColor: colors.border, borderWidth: 1, overflow: "hidden" }}>
      <PortalTabLinks pathname={pathname} />
      <ChristmasSnowCap />
    </View>
  </View>;
}
