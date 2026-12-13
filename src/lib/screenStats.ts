/** Liczby na ekrany Tydzień i Kronika: czyste funkcje z zapisów dnia i nocy. */
import { getWeekStartWarsaw, shiftDateStr } from './date';

interface DayRow { date: string | null; day_note: string | null; daily_win_tasks: { done: boolean | null; category: string | null; title: string }[] }
export interface NightRow { date: string; total_sleep_hours: number | null; steps: number | null }

const planned = (day: DayRow) => day.daily_win_tasks.filter((task) => task.title.trim());

export function sphereCompletion(days: DayRow[]) {
  const spheres = [
    { key: 'cialo', label: 'Ciało', tone: 'day-bg-green' },
    { key: 'duch', label: 'Duch', tone: 'day-bg-blue' },
    { key: 'konto', label: 'Konto', tone: 'day-bg-orange' },
    { key: null, label: 'Inne', tone: 'day-bg-muted' },
  ];
  const known = new Set(['cialo', 'duch', 'konto']);
  const tasks = days.flatMap(planned);
  return spheres.flatMap(({ key, label, tone }) => {
    const own = tasks.filter((task) => (key ? task.category === key : !known.has(task.category ?? '')));
    return own.length ? [{ label, tone, percent: Math.round((own.filter((task) => task.done).length / own.length) * 100) }] : [];
  });
}

export function fullDays(days: DayRow[]) {
  const withPlan = days.filter((day) => planned(day).length > 0);
  return { full: withPlan.filter((day) => planned(day).every((task) => task.done)).length, planned: withPlan.length };
}

/** Pięć tygodni od poniedziałku, z dzisiejszym w ostatnim wierszu. */
export function heatmap(days: DayRow[], today: string) {
  const start = shiftDateStr(getWeekStartWarsaw(today), -28);
  const byDate = new Map(days.map((day) => [day.date, day]));
  const cells = [];
  for (let date = start; date <= today; date = shiftDateStr(date, 1)) {
    const day = byDate.get(date);
    const tasks = day ? planned(day) : [];
    cells.push({ date, dayOfMonth: Number(date.slice(8)), done: tasks.filter((task) => task.done).length, planned: tasks.length });
  }
  return cells;
}

export function noteDays(days: DayRow[], limit = 3) {
  return days
    .filter((day) => day.date && day.day_note?.trim())
    .sort((a, b) => b.date!.localeCompare(a.date!))
    .slice(0, limit)
    .map((day) => ({ date: day.date!, note: day.day_note!.trim(), done: planned(day).filter((task) => task.done).length, planned: planned(day).length }));
}

/** Średnie z kolejnych tygodni (po 7 dni wstecz od dziś), od najstarszego; tydzień bez danych to 0. */
export function weeklyAverages(nights: NightRow[], today: string, field: 'total_sleep_hours' | 'steps', weeks = 6) {
  return Array.from({ length: weeks }, (_, index) => {
    const to = shiftDateStr(today, -7 * (weeks - 1 - index));
    const from = shiftDateStr(to, -7);
    const values = nights.filter((night) => night.date > from && night.date <= to).map((night) => night[field]).filter((v): v is number => v != null && v > 0);
    return values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : 0;
  });
}

/** Średnia z ostatnich 7 dni i różnica do 7 wcześniejszych. */
export function weekOverWeek(nights: NightRow[], today: string, field: 'total_sleep_hours' | 'steps') {
  const average = (from: string, to: string) => {
    const values = nights.filter((night) => night.date > from && night.date <= to).map((night) => night[field]).filter((v): v is number => v != null && v > 0);
    return values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : null;
  };
  const now = average(shiftDateStr(today, -7), today);
  const before = average(shiftDateStr(today, -14), shiftDateStr(today, -7));
  return now == null ? null : { value: now, change: before == null ? null : now - before };
}
