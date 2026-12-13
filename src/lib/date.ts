export * from '@vanguard/domain';
import { TIMEZONE } from '@vanguard/domain';

export function formatDayLabel(dateStr: string, todayStr: string, yesterdayStr?: string, padZero = false): string {
  if (dateStr === todayStr) return 'Dziś';
  if (yesterdayStr && dateStr === yesterdayStr) return 'Wczoraj';
  const parts = dateStr.split('-');
  if (parts.length < 3) return dateStr;
  const [, m, d] = parts;
  return padZero ? `${d}.${m}` : `${parseInt(d)}.${parseInt(m)}`;
}

export function formatDashboardDate(): string {
  const now = new Date();
  const dateStr = now.toLocaleDateString('pl-PL', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: TIMEZONE,
  });
  const timeStr = now.toLocaleTimeString('pl-PL', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: TIMEZONE,
  });
  return `${dateStr} · ${timeStr}`;
}

export function formatShortDateWarsaw(date: Date | string | number): string {
  return new Date(date).toLocaleDateString('pl-PL', {
    timeZone: TIMEZONE,
    day: '2-digit',
    month: '2-digit',
  });
}

/** Formats an ISO string, SQL timestamp, or Date into "HH:mm" in Europe/Warsaw timezone. */
export function formatTimeWarsaw(dateOrStr: Date | string | null | undefined): string {
  if (!dateOrStr) return '';
  if (dateOrStr instanceof Date) {
    return new Intl.DateTimeFormat('pl-PL', {
      timeZone: TIMEZONE,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(dateOrStr);
  }
  let s = dateOrStr.trim().replace(' ', 'T');
  if (/\+[0-9]{2}$/.test(s)) s += ':00';
  const d = new Date(s);
  if (isNaN(d.getTime())) return dateOrStr.slice(11, 16);
  return new Intl.DateTimeFormat('pl-PL', {
    timeZone: TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);
}

export function formatLongDateWarsaw(date: Date | string | number): string {
  return new Date(date).toLocaleDateString('pl-PL', {
    timeZone: TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatWeekdayWarsaw(date: Date | string): string {
  const d = typeof date === 'string' && date.length === 10 ? new Date(`${date}T12:00:00Z`) : new Date(date);
  return d.toLocaleDateString('pl-PL', {
    timeZone: TIMEZONE,
    weekday: 'long',
  });
}

import { addWeeks, format, startOfWeek, subWeeks } from 'date-fns';
import { getTodayWarsaw, shiftDateStr } from '@vanguard/domain';

export { getTodayWarsaw, shiftDateStr };

export function getWeekStartWarsaw(dateStr: string): string {
  const d = new Date(`${dateStr.slice(0, 10)}T12:00:00Z`);
  return format(startOfWeek(d, { weekStartsOn: 1 }), 'yyyy-MM-dd');
}

export function shiftWeekStart(weekStart: string, deltaWeeks: number): string {
  const d = new Date(`${weekStart.slice(0, 10)}T12:00:00Z`);
  const next = deltaWeeks >= 0 ? addWeeks(d, deltaWeeks) : subWeeks(d, Math.abs(deltaWeeks));
  return format(startOfWeek(next, { weekStartsOn: 1 }), 'yyyy-MM-dd');
}

export function isCurrentWeek(weekStart: string): boolean {
  return weekStart === getWeekStartWarsaw(getTodayWarsaw());
}

/** Returns a date label like "25 WRZ" — day + short month in uppercase Polish, Warsaw timezone.
 *  Pass a Date, ISO string, or timestamp. */
export function formatShortMonthLabel(date: Date | string | number): string {
  return new Date(date).toLocaleDateString('pl-PL', {
    timeZone: TIMEZONE,
    day: 'numeric',
    month: 'short',
  }).toUpperCase();
}

/** Nominative Polish month names, lowercase; capitalise for titles. */
export const MONTH_NAMES_PL = [
  'styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec',
  'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień',
] as const;
export const MONTH_TITLES_PL = MONTH_NAMES_PL.map((name) => name[0].toUpperCase() + name.slice(1));

/** Nagłówek ekranu: „niedziela, 13 grudnia”. */
export function formatDayHeading(date: Date): string {
  return date.toLocaleDateString('pl-PL', { timeZone: TIMEZONE, weekday: 'long', day: 'numeric', month: 'long' });
}

/** Nagłówek Tygodnia: „7 – 13 grudnia”, z dwoma miesiącami tylko na przełomie. */
export function formatWeekSpan(weekStart: string): string {
  const day = (offset: number) => new Date(Date.parse(`${weekStart}T12:00:00Z`) + offset * 86_400_000);
  const full = (date: Date) => date.toLocaleDateString('pl-PL', { timeZone: TIMEZONE, day: 'numeric', month: 'long' });
  const from = day(0);
  const to = day(6);
  return from.getUTCMonth() === to.getUTCMonth() ? `${from.getUTCDate()} – ${full(to)}` : `${full(from)} – ${full(to)}`;
}

/** Nagłówek Kroniki: „Grudzień 2026”. */
export function formatMonthHeading(date: Date): string {
  const label = date.toLocaleDateString('pl-PL', { timeZone: TIMEZONE, month: 'long', year: 'numeric' });
  return label.charAt(0).toUpperCase() + label.slice(1);
}
