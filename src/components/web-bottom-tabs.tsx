import { usePathname } from "expo-router";
import { ChristmasSnowCap } from "@/components/christmas/scene";
import { portalTabs, PortalTabLinks } from "@/components/portal-tab-links";
import { useApp } from "@/context/app-context";

export function WebBottomTabs() {
  const pathname = usePathname();
  const { christmas, colors, language, theme } = useApp();
  if (!portalTabs.some(tab => tab.href === pathname)) return null;
  return <nav className={`web-bottom-tabs ${theme === "dark" ? "web-bottom-tabs--dark" : ""}`}
    aria-label={language === "zh" ? "主导航" : "Main navigation"}
    style={christmas ? { backgroundColor: colors.surface, borderColor: colors.border, overflow: "hidden" } : undefined}>
    <PortalTabLinks pathname={pathname} />
    {christmas && <ChristmasSnowCap />}
  </nav>;
}
