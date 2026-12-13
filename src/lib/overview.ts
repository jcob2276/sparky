/** Liczby na pulpitowy Przegląd i Ekrany: czyste funkcje z danych, które pulpit już pobiera. */
import { rirEffectiveness, tagsForExercise } from '../data/exercises';
import { stimulusForExercise } from '../data/exerciseStimulus';
import { shiftDateStr } from './date';
import type { DeviceUsageRow } from './deviceUsage';
import type { DesktopSessionRow, LenieLogRow, MoveRow, OuraRow, PhoneUsageRow } from './desktopDashboardTypes';

const WEEKDAYS = ['nd', 'pn', 'wt', 'śr', 'cz', 'pt', 'so'];
export const shortWeekday = (date: string) => WEEKDAYS[new Date(`${date}T12:00:00Z`).getUTCDay()];

export function overdueTodos(moves: MoveRow[], today: string) {
  return moves
    .filter((move) => move.status === 'todo' && move.planned_for != null && move.planned_for.slice(0, 10) < today)
    .sort((a, b) => a.planned_for!.localeCompare(b.planned_for!));
}

export function upcomingTodos(moves: MoveRow[], today: string, limit = 6) {
  return moves
    .filter((move) => move.status === 'todo' && move.planned_for != null && move.planned_for.slice(0, 10) >= today)
    .sort((a, b) => a.planned_for!.localeCompare(b.planned_for!))
    .slice(0, limit);
}

/** Ostatnie `count` nocy z zapisanym snem, od najstarszej. */
export function sleepNights(oura: OuraRow[], count = 14) {
  return oura
    .filter((row) => (row.total_sleep_hours ?? 0) > 0)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-count)
    .map((row) => ({ date: row.date, hours: row.total_sleep_hours as number, hrv: row.hrv_avg, rhr: row.rhr_avg }));
}

export function average(values: number[]): number | null {
  return values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : null;
}

/** Sen w noce z telefonem po 23:00 ponad 30 minut i w pozostałe. Wpis telefonu z dnia D dotyczy nocy kończącej się D+1. */
export function lateScreenSleep(phone: PhoneUsageRow[], oura: OuraRow[]) {
  const sleep = new Map(oura.map((row) => [row.date, row.total_sleep_hours]));
  const late: number[] = [];
  const calm: number[] = [];
  for (const day of phone) {
    const hours = sleep.get(shiftDateStr(day.date, 1));
    if (hours) (day.late_night_minutes > 30 ? late : calm).push(hours);
  }
  if (late.length < 3 || calm.length < 3) return null;
  return { late: average(late) as number, calm: average(calm) as number, nights: late.length + calm.length };
}

export function habitDays(logs: LenieLogRow[], today: string) {
  const since = (days: number) => logs.filter((log) => log.date > shiftDateStr(today, -days)).length;
  return { week: since(7), month: since(30) };
}

/** Serie efektywne z 7 dni na partię, od największej; partie bez serii zostają z zerem. */
export function muscleSets(sessions: DesktopSessionRow[], today: string, muscles: readonly string[]) {
  const sets = new Map(muscles.map((muscle) => [muscle, 0]));
  for (const session of sessions) {
    if (!session.date || session.date <= shiftDateStr(today, -7)) continue;
    for (const log of session.exercise_logs) {
      const tags = log.muscle_tags?.length ? log.muscle_tags : tagsForExercise(log.exercise_name);
      for (const [tag, value] of Object.entries(stimulusForExercise(log.exercise_name, tags))) {
        const current = sets.get(tag);
        if (current != null) sets.set(tag, current + ((value.direct ?? 0) + (value.indirect ?? 0)) * rirEffectiveness(log.rir));
      }
    }
  }
  return [...sets].map(([muscle, value]) => ({ muscle, sets: Math.round(value * 10) / 10 })).sort((a, b) => b.sets - a.sets);
}

/** Godziny na każdym urządzeniu w kolejnych pełnych dniach (bez dzisiejszego). */
export function screenDays(rows: DeviceUsageRow[], today: string, days = 7) {
  return Array.from({ length: days }, (_, index) => {
    const date = shiftDateStr(today, index - days);
    const hours = (device: string) => rows.filter((row) => row.date === date && row.device === device).reduce((sum, row) => sum + row.total_minutes, 0) / 60;
    return { date, iphone: hours('iphone'), mac: hours('mac') };
  });
}

/** Najdłużej używane aplikacje jednego urządzenia w podanych dniach, w godzinach. */
export function topApps(rows: DeviceUsageRow[], device: string, since: string, limit = 8) {
  const apps = new Map<string, number>();
  for (const row of rows) {
    if (row.device !== device || row.date < since) continue;
    for (const app of row.apps) apps.set(app.app, (apps.get(app.app) ?? 0) + app.min / 60);
  }
  return [...apps].map(([name, hours]) => ({ name, hours })).sort((a, b) => b.hours - a.hours).slice(0, limit);
}
