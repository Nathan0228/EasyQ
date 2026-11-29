import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AppState, Platform } from "react-native";
import { apiConfigured, themeAPI } from "@/lib/blog-api";
import { getStored, setStored } from "@/lib/storage";
import { isThemeSchedule, scheduleStatus, type ThemeSchedule } from "@/themes/schedule";

const pollInterval = 60_000;
const ThemeScheduleContext = createContext<{
  schedule: ThemeSchedule | null;
  status: ReturnType<typeof scheduleStatus>;
  applySavedSchedule: (schedule: ThemeSchedule) => void;
} | null>(null);

export function ThemeScheduleProvider({ children }: { children: ReactNode }) {
  const [schedule, setSchedule] = useState<ThemeSchedule | null>(null);
  const [now, setNow] = useState(Date.now);
  const generation = useRef(0);
  const publishedVersion = useRef(0);

  const applySavedSchedule = useCallback((next: ThemeSchedule) => {
    if (next.version <= publishedVersion.current) return;
    publishedVersion.current = next.version;
    generation.current++;
    setSchedule(next);
    setNow(Date.now());
    void setStored(themeAPI.cacheKey, JSON.stringify(next)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!apiConfigured) return;
    let active = true;
    let pending = false;
    const initial = generation.current;
    void getStored(themeAPI.cacheKey).then(raw => {
      const cached: unknown = raw ? JSON.parse(raw) : null;
      if (active && generation.current === initial && isThemeSchedule(cached)) setSchedule(cached);
    }).catch(() => {});

    const web = Platform.OS === "web" && typeof document !== "undefined";
    function refresh() {
      const foreground = web ? document.visibilityState !== "hidden"
        : AppState.currentState !== "background" && AppState.currentState !== "inactive";
      if (!foreground) return;
      setNow(Date.now());
      if (pending) return;
      pending = true;
      const started = generation.current;
      void themeAPI.get().then(next => {
        if (active && started === generation.current) applySavedSchedule(next);
      }).catch(() => {
        // A cached schedule can still expire while offline.
      }).finally(() => { pending = false; });
    }

    refresh();
    const interval = setInterval(refresh, pollInterval);
    const appState = web ? null : AppState.addEventListener("change", refresh);
    if (web) {
      document.addEventListener("visibilitychange", refresh);
      window.addEventListener("focus", refresh);
      window.addEventListener("online", refresh);
    }
    return () => {
      active = false;
      clearInterval(interval);
      appState?.remove();
      if (web) {
        document.removeEventListener("visibilitychange", refresh);
        window.removeEventListener("focus", refresh);
        window.removeEventListener("online", refresh);
      }
    };
  }, [applySavedSchedule]);

  useEffect(() => {
    if (schedule?.preset !== "christmas") return;
    const boundary = [Date.parse(schedule.startsAt), Date.parse(schedule.endsAt)].find(time => time > now);
    if (boundary === undefined) return;
    const timer = setTimeout(() => setNow(Date.now()), Math.min(2_147_483_647, Math.max(1, boundary - Date.now())));
    return () => clearTimeout(timer);
  }, [now, schedule]);

  const status = scheduleStatus(schedule, now);
  const value = useMemo(() => ({ schedule, status, applySavedSchedule }), [schedule, status, applySavedSchedule]);
  return <ThemeScheduleContext.Provider value={value}>
    {children}
  </ThemeScheduleContext.Provider>;
}

export function useThemeSchedule() {
  const context = useContext(ThemeScheduleContext);
  if (!context) throw new Error("ThemeScheduleProvider is missing");
  return context;
}
