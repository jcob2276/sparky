
import type { ReviewDay } from './reviewCycle.types';
import { shiftDateStr } from '../date';

interface DayRows {
  wins: Array<{ date: string | null; day_note?: string | null; daily_win_tasks?: Array<{ title: string | null; done: boolean | null }> | null }>;
  scores: Array<{ date: string; day_score: number | null }>;
  sleep: Array<{
    date: string;
    total_sleep_hours: number | null;
    bedtime_timestamp: string | null;
    bedtime_end_timestamp?: string | null;
    deep_sleep_hours?: number | null;
    rem_sleep_hours?: number | null;
    sleep_score?: number | null;
    readiness_score?: number | null;
    sleep_efficiency?: number | null;
    hrv_avg?: number | null;
    rhr_avg?: number | null;
    steps?: number | null;
  }>;
  phone: Array<{ date: string; total_minutes: number | null; late_night_minutes?: number | null; unlocks?: number | null }>;
}

const TIME_PL = new Intl.DateTimeFormat('pl-PL', { timeZone: 'Europe/Warsaw', hour: '2-digit', minute: '2-digit', hour12: false });

/** Zaśnięcie jako HH:MM i minuty na osi wieczoru (po północy dalej rośnie, żeby 00:30 było „później” niż 23:30). */
export function bedtimeOf(timestamp: string | null): { label: string; minutes: number } | null {
  if (!timestamp) return null;
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return null;
  const label = TIME_PL.format(date);
  const [h, m] = label.split(':').map(Number);
  const minutes = (h < 12 ? h + 24 : h) * 60 + m;
  return { label, minutes };
}

const byDate = <T extends { date: string | null }>(rows: T[]) => new Map(rows.map((r) => [r.date ?? '', r]));

const round1 = (value: number | null | undefined): number | null =>
  value != null && Number.isFinite(value) ? Math.round(value * 10) / 10 : null;

/** `length` dni od `weekStart` (domyślnie tydzień), każdy z oceną, snem, zadaniami i telefonem (null, gdy brak danych). */
export function buildReviewDays(weekStart: string, rows: DayRows, length = 7): ReviewDay[] {
  const wins = byDate(rows.wins);
  const scores = byDate(rows.scores);
  const sleep = byDate(rows.sleep);
  const phone = byDate(rows.phone);

  return Array.from({ length }, (_, i) => {
    const date = shiftDateStr(weekStart, i);
    const win = wins.get(date);
    const tasks = (win?.daily_win_tasks ?? []).filter((t) => t.title?.trim());
    const night = sleep.get(date);
    const bedtime = bedtimeOf(night?.bedtime_timestamp ?? null);
    const wakeTime = bedtimeOf(night?.bedtime_end_timestamp ?? null)?.label ?? null;
    const sleepHours = round1(night?.total_sleep_hours);
    const remHours = round1(night?.rem_sleep_hours);
    const deepHours = round1(night?.deep_sleep_hours);
    const lightHours = sleepHours != null && remHours != null && deepHours != null
      ? round1(Math.max(0, sleepHours - remHours - deepHours))
      : null;
    return {
      date,
      score: scores.get(date)?.day_score ?? null,
      sleepHours,
      bedtime: bedtime?.label ?? null,
      bedtimeMinutes: bedtime?.minutes ?? null,
      wakeTime,
      remHours,
      deepHours,
      lightHours,
      sleepScore: night?.sleep_score ?? null,
      readinessScore: night?.readiness_score ?? null,
      sleepEfficiency: night?.sleep_efficiency ?? null,
      hrvAvg: night?.hrv_avg != null ? Math.round(night.hrv_avg) : null,
      rhrAvg: night?.rhr_avg != null ? Math.round(night.rhr_avg) : null,
      steps: night?.steps ?? null,
      tasksDone: tasks.filter((t) => t.done).length,
      tasksTotal: tasks.length,
      phoneMinutes: phone.get(date)?.total_minutes ?? null,
      lateNightMinutes: phone.get(date)?.late_night_minutes ?? null,
      phoneUnlocks: phone.get(date)?.unlocks ?? null,
      hasNote: Boolean(win?.day_note?.trim()),
    };
  });
}
