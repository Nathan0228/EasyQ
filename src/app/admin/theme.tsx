import { useEffect, useState } from "react";
import { Pressable, Switch, View } from "react-native";
import { AdminLogin } from "@/components/admin-login";
import { AppIcon } from "@/components/app-icon";
import { AppText } from "@/components/app-text";
import { ChristmasPreview } from "@/components/christmas/scene";
import { Loading, Notice, PortalScreen, TextLink } from "@/components/portal-ui";
import { AppButton } from "@/components/ui";
import { useApp } from "@/context/app-context";
import { useBlogSession } from "@/context/blog-session";
import { useThemeSchedule } from "@/context/theme-schedule";
import { ApiError, themeAPI } from "@/lib/blog-api";
import { defaultPaletteIds, defaultPalettes, type DefaultPalette } from "@/themes/default";
import { christmasSeason, localDateTime, parseLocalDateTime, type ThemeSchedule } from "@/themes/schedule";
import { RecordDateTimeFields } from "@/traval/date-time-fields";

export default function ThemeAdmin() {
  const { token } = useBlogSession();
  return token ? <ThemeEditor key={token} token={token} /> : <AdminLogin />;
}

function ThemeEditor({ token }: { token: string }) {
  const { colors, language, monochrome } = useApp();
  const { setToken } = useBlogSession();
  const { status, applySavedSchedule } = useThemeSchedule();
  const zh = language === "zh";
  const [saved, setSaved] = useState<ThemeSchedule | null>(null);
  const [preset, setPreset] = useState<ThemeSchedule["preset"]>("default");
  const [defaultPalette, setDefaultPalette] = useState<DefaultPalette>("forest");
  const [dates, setDates] = useState(christmasSeason);
  const [snowfall, setSnowfall] = useState(true);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [readAttempt, setReadAttempt] = useState(0);
  const isChristmas = preset === "christmas";

  useEffect(() => {
    let active = true;
    void themeAPI.get().then(schedule => {
      if (!active) return;
      applySavedSchedule(schedule);
      setSaved(schedule);
      setPreset(schedule.preset);
      setDefaultPalette(schedule.defaultPalette ?? "forest");
      setDates(schedule.preset === "christmas" ? {
        start: localDateTime(new Date(schedule.startsAt)),
        end: localDateTime(new Date(schedule.endsAt)),
      } : christmasSeason());
      setSnowfall(schedule.preset === "default" || schedule.snowfall);
      setConflict(false);
      setConfirmed(false);
    }).catch(e => {
      if (active) setError(e instanceof Error ? e.message : "无法读取主题排期 / Could not load the schedule.");
    }).finally(() => {
      if (active) setBusy(false);
    });
    return () => { active = false; };
  }, [applySavedSchedule, readAttempt]);

  const priorStart = saved?.preset === "christmas" ? new Date(saved.startsAt) : null;
  const priorEnd = saved?.preset === "christmas" ? new Date(saved.endsAt) : null;
  const start = priorStart && localDateTime(priorStart) === dates.start ? priorStart : parseLocalDateTime(dates.start);
  const end = priorEnd && localDateTime(priorEnd) === dates.end ? priorEnd : parseLocalDateTime(dates.end);
  const valid = !isChristmas || Boolean(start && end && start < end);
  const changed = saved && (saved.preset !== preset || (saved.defaultPalette ?? "forest") !== defaultPalette || (
    saved.preset === "christmas" && (localDateTime(new Date(saved.startsAt)) !== dates.start ||
      localDateTime(new Date(saved.endsAt)) !== dates.end || saved.snowfall !== snowfall)
  ));

  async function save() {
    if (!saved || busy || !changed || !valid || conflict) return;
    // An older API rejects the new field, but can still save seasonal schedules.
    const settings = saved.defaultPalette ? { version: saved.version, defaultPalette } : { version: saved.version };
    const next: ThemeSchedule = isChristmas && start && end
      ? { ...settings, preset, startsAt: start.toISOString(), endsAt: end.toISOString(), snowfall }
      : { ...settings, preset: "default", startsAt: null, endsAt: null, snowfall: false };
    setBusy(true);
    setError("");
    setConfirmed(false);
    try {
      const result = await themeAPI.save(token, next);
      applySavedSchedule(result);
      setSaved(result);
      setConfirmed(true);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setToken(null);
      setConflict(e instanceof ApiError && e.status === 409);
      setError(e instanceof Error ? e.message : (zh ? "无法保存主题排期。" : "Could not save the schedule."));
    } finally {
      setBusy(false);
    }
  }

  const options = [
    { id: "default", title: zh ? "EasyQ 默认" : "EasyQ default" },
    { id: "christmas", title: zh ? "圣诞小屋" : "Christmas in EasyQ" },
  ] as const;
  const paletteLabel = zh ? "默认主题配色" : "Default theme palette";
  const published = {
    default: zh ? "线上使用默认主题" : "Default theme is live",
    upcoming: zh ? "圣诞主题已排期" : "Christmas theme is scheduled",
    active: zh ? "圣诞主题正在展示" : "Christmas theme is live",
    ended: zh ? "圣诞排期已结束，线上使用默认主题" : "Christmas has ended and the default theme is live",
  };

  return <PortalScreen>
    <TextLink href="/admin" label={zh ? "← 管理页" : "← Admin"} />
    <AppText accessibilityRole="header" className="mb-3 mt-4 text-[34px] font-semibold">
      {zh ? "主题管理" : "Theme management"}
    </AppText>
    {error !== "" && <Notice message={error} />}
    {(!saved || conflict) && !busy && <View className="self-start">
      <AppButton compact variant="secondary" iconName="refresh" label={zh ? "重新读取排期" : "Reload schedule"} onPress={() => {
        setBusy(true);
        setError("");
        setReadAttempt(attempt => attempt + 1);
      }} />
    </View>}
    {!saved && busy && <Loading />}
    {saved && <>
      <AppText className="mb-5 text-sm leading-6" style={{ color: colors.secondary }}>
        {published[status]}{zh ? "。访客可按自己的偏好切换日间与夜间。" : ". Visitors can choose day or night mode."}
      </AppText>
      <View className="gap-5 rounded-2xl border p-4 sm:p-6" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
        <View className="gap-2">
          <AppText className="text-sm font-semibold">{paletteLabel}</AppText>
          <View accessibilityRole="radiogroup" accessibilityLabel={paletteLabel} className="flex-row flex-wrap gap-2">
            {defaultPaletteIds.map(id => {
              const { light: preview, [language]: title } = defaultPalettes[id];
              const checked = id === defaultPalette;
              const disabled = busy || saved.defaultPalette === undefined;
              return <Pressable key={id} accessibilityRole="radio" accessibilityLabel={title}
                aria-checked={checked} disabled={disabled}
                onPress={() => { setDefaultPalette(id); setConfirmed(false); }}
                className="ui-pressable min-h-11 grow basis-[138px] flex-row items-center gap-2 rounded-xl border px-3 py-2 sm:basis-[180px]"
                style={{ backgroundColor: checked ? colors.surfaceSoft : colors.background, borderColor: checked ? colors.accent : colors.border }}>
                <View aria-hidden className="h-5 w-5 items-center justify-center rounded-full border"
                  style={{ backgroundColor: preview.background, borderColor: preview.border }}>
                  <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: preview.accent }} />
                </View>
                <AppText className="min-w-0 flex-1 text-sm font-medium">{title}</AppText>
                {checked && <AppIcon name="check" size={16} color={colors.accent} />}
              </Pressable>;
            })}
          </View>
          {saved.defaultPalette === undefined ? (
            <AppText className="text-xs leading-5" style={{ color: colors.secondary }}>
              {zh ? "更新主题 API 后即可切换配色。" : "Update the theme API to change the palette."}
            </AppText>
          ) : status === "active" && (
            <AppText className="text-xs leading-5" style={{ color: colors.secondary }}>
              {zh ? "节日排期结束后，公开页面会使用此配色。" : "Public pages will use this palette when the seasonal theme ends."}
            </AppText>
          )}
        </View>
        <View accessibilityRole="radiogroup" accessibilityLabel={zh ? "主题预设" : "Theme preset"} className="flex-row flex-wrap gap-2">
          {options.map(option => {
            const checked = preset === option.id;
            return <Pressable key={option.id} accessibilityRole="radio" aria-checked={checked}
              disabled={busy} onPress={() => { setPreset(option.id); setConfirmed(false); }}
              className="ui-pressable min-h-11 justify-center rounded-xl border px-4"
              style={{ backgroundColor: checked ? colors.surfaceSoft : colors.background, borderColor: checked ? colors.accent : colors.border }}>
              <AppText className="text-sm font-semibold" style={{ color: checked ? colors.accent : colors.text }}>{option.title}</AppText>
            </Pressable>;
          })}
        </View>
        {isChristmas && <>
          <AppText className="text-xs leading-5" style={{ color: colors.secondary }}>
            {zh ? "按当前设备时区显示。开始时自动启用，结束时恢复默认主题。" : "Times use this device’s time zone. The theme starts and returns to default automatically."}
          </AppText>
          <RecordDateTimeFields start={dates.start} end={dates.end} requireTime
            startLabel={zh ? "开始时间" : "Start time"} endLabel={zh ? "结束时间" : "End time"} disabled={busy}
            onChange={(field, value) => { setDates(old => ({ ...old, [field]: value })); setConfirmed(false); }} />
          {!valid && <AppText className="text-sm" style={{ color: colors.danger }}>
            {zh ? "请填写有效的起止时间，且结束须晚于开始。" : "Enter valid start and end times. The end must be later than the start."}
          </AppText>}
          <View className="flex-row items-center justify-between gap-3">
            <AppText className="shrink text-sm font-semibold">{zh ? "轻量飘雪" : "Gentle snowfall"}</AppText>
            <Switch accessibilityLabel={zh ? "轻量飘雪" : "Gentle snowfall"} value={snowfall}
              disabled={busy} onValueChange={value => { setSnowfall(value); setConfirmed(false); }}
              trackColor={monochrome ? { false: colors.secondary, true: colors.accent } : { true: colors.accent }}
              thumbColor={monochrome ? colors.surface : undefined}
              ios_backgroundColor={monochrome ? colors.secondary : undefined} />
          </View>
        </>}
        <View className="flex-row flex-wrap items-center gap-3">
          <AppButton iconName="save" label={busy ? (zh ? "处理中…" : "Working…") : (zh ? "保存主题" : "Save theme")}
            disabled={busy || !changed || !valid || conflict} onPress={() => void save()} />
          {confirmed && <AppText accessibilityLiveRegion="polite" className="text-sm" style={{ color: colors.success }}>
            {zh ? "已保存" : "Saved"}
          </AppText>}
        </View>
      </View>
      {isChristmas && <ChristmasPreview snowfall={snowfall} />}
    </>}
  </PortalScreen>;
}
