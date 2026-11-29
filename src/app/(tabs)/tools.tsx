import { AppText } from "@/components/app-text";
import { InternalToolsCarousel } from "@/components/internal-tools-carousel";
import { Loading, Notice, PortalScreen } from "@/components/portal-ui";
import { ExternalToolCard } from "@/components/tool-card";
import { useApp } from "@/context/app-context";
import { visibleInternalTools } from "@/lib/internal-tools";
import { useToolDirectory } from "@/lib/use-tool-directory";
import { View } from "react-native";

function ToolSectionTitle({ title, count }: { title: string; count?: number }) {
  const { colors } = useApp();
  return (
    <View className="flex-row items-start gap-1.5">
      <AppText
        accessibilityRole="header"
        accessibilityLabel={count === undefined ? title : `${title} ${count}`}
        className="text-lg font-semibold"
      >
        {title}
      </AppText>
      {count !== undefined && (
        <AppText aria-hidden className="text-xs font-semibold leading-4" style={{ color: colors.accent }}>{count}</AppText>
      )}
    </View>
  );
}

export default function Tools() {
  const { colors, language } = useApp();
  const zh = language === "zh";
  const { directory, error, retry } = useToolDirectory();
  const builtIn = directory ? visibleInternalTools(directory.hiddenInternalTools) : [];
  const tools = directory?.tools ?? [];
  return (
    <PortalScreen tabs>
      <AppText
        accessibilityRole="header"
        className="mb-8 mt-6 text-[38px] font-semibold leading-[48px]"
      >
        {zh ? "工具箱" : "Toolbox"}
      </AppText>
      <View className="mb-3">
        <ToolSectionTitle title={zh ? "站内工具" : "EasyQ tools"} count={directory ? builtIn.length : undefined} />
      </View>
      {builtIn.length > 0 && <InternalToolsCarousel key={builtIn.join(",")} slides={builtIn} />}
      {directory && !builtIn.length && (
        <AppText className="py-3 text-sm" style={{ color: colors.secondary }}>
          {zh ? "暂无站内工具。" : "No EasyQ tools yet."}
        </AppText>
      )}
      <View className="mb-4 mt-9 flex-row items-center gap-4">
        <ToolSectionTitle
          title={zh ? "站外工具" : "External tools"}
          count={directory ? tools.length : undefined}
        />
        <View
          className="h-px flex-1"
          style={{ backgroundColor: colors.border }}
        />
      </View>
      <View className="-mx-2 flex-row flex-wrap">
        {tools.map((tool) => (
          <View key={tool.id} className="mb-4 w-full px-2 sm:w-1/2">
            <ExternalToolCard tool={tool} />
          </View>
        ))}
      </View>
      {!directory && !error && <Loading />}
      {error && (
        <Notice
          message={
            directory
              ? zh
                ? "更新失败，正在显示已缓存的工具列表，请稍后重试。"
                : "Could not refresh. Showing the saved tools; please try again later."
              : zh
                ? "暂时无法加载工具列表，请稍后重试。"
                : "Tools are temporarily unavailable. Please try again."
          }
          retry={retry}
        />
      )}
      {directory && tools.length === 0 && (
        <AppText className="py-3 text-sm" style={{ color: colors.secondary }}>
          {zh ? "暂无站外工具。" : "No external tools yet."}
        </AppText>
      )}
    </PortalScreen>
  );
}
