import { usePathname } from "expo-router";
import type { CSSProperties, ReactNode } from "react";
import { BrandHeaderContent } from "@/components/ui";
import { ChristmasGarland } from "@/components/christmas/scene";
import { useApp } from "@/context/app-context";
import { usePageMetadata } from "@/lib/use-page-metadata";

export function SiteFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  usePageMetadata(pathname);
  const { colors, christmas, alternatePalette, monochrome, questions, ready } = useApp();
  const isQuestion = pathname.startsWith("/question/");
  const question = questions.find(item => pathname === `/question/${item.id}`);
  // Preserve the distraction-free handoff screen while an answer is pending.
  const handoff = isQuestion && (!ready || Boolean(question && !question.answer));

  const style = {
    backgroundColor: colors.background,
    ...(alternatePalette && {
      "--palette-accent": colors.accent,
      "--palette-border": colors.border,
      "--palette-surface": colors.surface,
      "--palette-surface-soft": colors.surfaceSoft,
    }),
  } as CSSProperties;

  return <div className={`site-frame${alternatePalette ? " site-frame--alternate-palette" : ""}${monochrome ? " site-frame--monochrome" : ""}`} style={style}>
    <header className="site-header" style={{
      backgroundColor: christmas ? colors.surface : colors.background,
      borderColor: christmas ? "transparent" : colors.border,
    }}>
      <div className="site-header-inner">
        <BrandHeaderContent compact showPreferences={!handoff} showSubtitle={false} />
      </div>
      {christmas && <ChristmasGarland />}
    </header>
    <div className="site-page">{children}</div>
  </div>;
}
