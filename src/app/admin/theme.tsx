import { useEffect, useState } from "react";
import { Pressable, Switch, View } from "react-native";
import { AdminLogin } from "@/components/admin-login";
import { AppText } from "@/components/app-text";
import { ChristmasPreview } from "@/components/christmas/scene";
import { Loading, Notice, PortalScreen, TextLink } from "@/components/portal-ui";
import { AppButton } from "@/components/ui";
import { useApp } from "@/context/app-context";
import { useBlogSession } from "@/context/blog-session";
import { useThemeSchedule } from "@/context/theme-schedule";
import { ApiError, themeAPI } from "@/lib/blog-api";
import { christmasSeason, localDateTime, parseLocalDateTime, type ThemeSchedule } from "@/themes/schedule";
import { RecordDateTimeFields } from "@/traval/date-time-fields";

export default function ThemeAdmin() {
  const { token } = useBlogSession();
  return token ? <ThemeEditor key={token} token={token} /> : <AdminLogin />;
}

function ThemeEditor({ token }: { token: string }) {
  const { colors, language } = useApp();
  const { setToken } = useBlogSession();
  const { status, applySavedSchedule } = useThemeSchedule();
  const zh = language === "zh";
  const [saved, setSaved] = useState<ThemeSchedule | null>(null);
  const [preset, setPreset] = useState<ThemeSchedule["preset"]>("default");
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
  const changed = saved && (saved.preset !== preset || (
    saved.preset === "christmas" && (localDateTime(new Date(saved.startsAt)) !== dates.start ||
      localDateTime(new Date(saved.endsAt)) !== dates.end || saved.snowfall !== snowfall)
  ));

  async function save() {
    if (!saved || busy || !changed || !valid || conflict) return;
    const next: ThemeSchedule = isChristmas && start && end
      ? { preset, startsAt: start.toISOString(), endsAt: end.toISOString(), snowfall, version: saved.version }
      : { preset: "default", startsAt: null, endsAt: null, snowfall: false, version: saved.version };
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
        <View accessibilityRole="radiogroup" accessibilityLabel={zh ? "主题预设" : "Theme preset"} className="flex-row flex-wrap gap-2">
          {options.map(option => {
            const checked = preset === option.id;
            return <Pressable key={option.id} accessibilityRole="radio" accessibilityState={{ checked, disabled: busy }}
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
              trackColor={{ true: colors.accent }} />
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
