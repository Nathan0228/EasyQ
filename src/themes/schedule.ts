import { isDefaultPalette, type DefaultPalette } from "./default";

export type ThemeSchedule = (
  | { preset: "default"; startsAt: null; endsAt: null; snowfall: false; version: number }
  | { preset: "christmas"; startsAt: string; endsAt: string; snowfall: boolean; version: number }
) & { defaultPalette?: DefaultPalette };

export function isThemeSchedule(value: unknown): value is ThemeSchedule {
  if (!value || typeof value !== "object") return false;
  const { preset, startsAt, endsAt, snowfall, version, defaultPalette } = value as Record<string, unknown>;
  if (typeof version !== "number" || !Number.isSafeInteger(version) || version < 1) return false;
  if (defaultPalette !== undefined && !isDefaultPalette(defaultPalette)) return false;
  if (preset === "default") return startsAt === null && endsAt === null && snowfall === false;
  return preset === "christmas" && typeof snowfall === "boolean" &&
    typeof startsAt === "string" && typeof endsAt === "string" && Date.parse(startsAt) < Date.parse(endsAt);
}

export function scheduleStatus(schedule: ThemeSchedule | null, now: number): "default" | "upcoming" | "ended" | "active" {
  if (schedule?.preset !== "christmas") return "default";
  if (now < Date.parse(schedule.startsAt)) return "upcoming";
  if (now >= Date.parse(schedule.endsAt)) return "ended";
  return "active";
}

export function isSeasonalPage(pathname: string) {
  return ["/", "/blog", "/tags", "/tools", "/ask", "/history", "/traval", "/vonbell"].includes(pathname) ||
    pathname.startsWith("/blog/");
}

const pad = (part: number) => String(part).padStart(2, "0");

export function localDateTime(date: Date) {
  return `${String(date.getFullYear()).padStart(4, "0")}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function parseLocalDateTime(value: string) {
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(value.replace(" ", "T"));
  return Number.isFinite(date.getTime()) && date.getFullYear() >= 1000 && localDateTime(date) === value
    ? date
    : null;
}

export function christmasSeason(now = new Date()) {
  // The previous December still belongs to the current season in January.
  const year = now.getFullYear() - Number(now.getMonth() === 0);
  return {
    start: localDateTime(new Date(year, 11, 1)),
    end: localDateTime(new Date(year + 1, 1, 1)),
  };
}
