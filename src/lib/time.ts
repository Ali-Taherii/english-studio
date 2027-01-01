import type { Locale } from "@/i18n/config";
import { formatDate } from "@/lib/format";

// Times are stored in UTC and shown in the reader's own timezone. Forms work in the teacher's
// timezone: <input type="datetime-local"> has no zone of its own.

export const defaultTimezone = "Asia/Tehran";

export function isTimezone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return Boolean(value);
  } catch {
    return false;
  }
}

// 2026-11-04T18:00 as the clock on the wall shows it in that timezone.
export function toLocalInput(date: Date | string, timezone: string): string {
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: timezone,
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(date));
  return parts.replace(" ", "T");
}

export const toLocalDay = (date: Date | string, timezone: string) => toLocalInput(date, timezone).slice(0, 10);

const localPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;

// The other way: a wall-clock time in a timezone to the moment it stands for. Null if unreadable.
export function fromLocalInput(value: string, timezone: string): Date | null {
  if (!localPattern.test(value)) return null;
  const wanted = Date.parse(`${value.slice(0, 16)}:00Z`);
  if (Number.isNaN(wanted)) return null;
  let guess = wanted;
  // Twice, because the offset can change between the first guess and the answer (clock changes).
  for (let i = 0; i < 2; i++) guess += wanted - Date.parse(`${toLocalInput(new Date(guess), timezone)}:00Z`);
  return new Date(guess);
}

// Calendar days as plain YYYY-MM-DD strings, free of timezones.
export const addDays = (day: string, count: number) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + count * 86_400_000).toISOString().slice(0, 10);

export const weekday = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay();

// Weeks start on Saturday in Persian and on Monday in English (L5).
export const weekDays: Record<Locale, number[]> = { fa: [6, 0, 1, 2, 3, 4, 5], en: [1, 2, 3, 4, 5, 6, 0] };

export const startOfWeek = (day: string, locale: Locale) => addDays(day, -weekDays[locale].indexOf(weekday(day)));

export const weekdayName = (locale: Locale, index: number) =>
  // 2024-01-07 was a Sunday.
  formatDate(locale, `2024-01-${String(7 + index).padStart(2, "0")}T12:00:00Z`, {
    dateStyle: undefined,
    weekday: "long",
    timeZone: "UTC",
  });

export const formatDateTime = (locale: Locale, date: Date | string, timezone: string) =>
  formatDate(locale, date, { dateStyle: "medium", timeStyle: "short", timeZone: timezone });

export const formatTime = (locale: Locale, date: Date | string, timezone: string) =>
  formatDate(locale, date, { dateStyle: undefined, timeStyle: "short", timeZone: timezone });

// "Wednesday 4 November", for a day of the calendar.
export const formatDay = (locale: Locale, day: string) =>
  formatDate(locale, `${day}T12:00:00Z`, {
    dateStyle: undefined,
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
