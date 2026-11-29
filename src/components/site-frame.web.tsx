import { usePathname } from "expo-router";
import type { ReactNode } from "react";
import { BrandHeaderContent } from "@/components/ui";
import { ChristmasGarland } from "@/components/christmas/scene";
import { useApp } from "@/context/app-context";
import { usePageMetadata } from "@/lib/use-page-metadata";

export function SiteFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  usePageMetadata(pathname);
  const { colors, christmas, questions, ready } = useApp();
  const isQuestion = pathname.startsWith("/question/");
  const question = questions.find(item => pathname === `/question/${item.id}`);
  // Preserve the distraction-free handoff screen while an answer is pending.
  const handoff = isQuestion && (!ready || Boolean(question && !question.answer));

  return <div className="site-frame" style={{ backgroundColor: colors.background }}>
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
