
import type { ReviewDietDay, ReviewDietSummary, ReviewHabitSummary, ReviewWeekSnapshot } from './reviewCycle.types';
import { shiftDateStr } from '../date';

const TIME_PL = new Intl.DateTimeFormat('pl-PL', {
  timeZone: 'Europe/Warsaw',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const mean = (nums: number[]): number | null =>
  nums.length ? Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10 : null;

const meanInt = (nums: number[]): number | null =>
  nums.length ? Math.round(nums.reduce((a, b) => a + b, 0) / nums.length) : null;

function timeWindowLabel(hour: number): string {
  if (hour >= 22 || hour < 4) return 'Noc (22:00–04:00)';
  if (hour >= 4 && hour < 12) return 'Poranek (04:00–12:00)';
  if (hour >= 12 && hour < 18) return 'Popołudnie (12:00–18:00)';
  return 'Wieczór (18:00–22:00)';
}

export function buildHabitSummary(
  rows: Array<{ date: string | null; logged_at: string | null; final_stimulus: string | null; context_note: string | null }>,
  prevCount: number,
): ReviewHabitSummary {
  const stimMap = new Map<string, number>();
  const winMap = new Map<string, number>();
  const entries = rows.map((r) => {
    const stimulus = r.final_stimulus?.trim() || 'Nieokreślony';
    stimMap.set(stimulus, (stimMap.get(stimulus) ?? 0) + 1);

    let time = '';
    if (r.logged_at) {
      const d = new Date(r.logged_at);
      if (!Number.isNaN(d.getTime())) {
        time = TIME_PL.format(d);
        const h = Number(time.split(':')[0]);
        const win = timeWindowLabel(Number.isFinite(h) ? h : 12);
        winMap.set(win, (winMap.get(win) ?? 0) + 1);
      }
    }

    return { date: r.date ?? '', time, stimulus, note: r.context_note?.trim() || null };
  });

  const stimuli = [...stimMap.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
  const timeWindows = [...winMap.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);

  return { count: rows.length, prevCount, stimuli, timeWindows, entries };
}

export interface SnapshotInputs {
  oura: Array<{
    total_sleep_hours: number | null;
    hrv_avg: number | null;
    rhr_avg: number | null;
    readiness_score: number | null;
    sleep_score: number | null;
    steps: number | null;
  }>;
  phone: Array<{
    total_minutes: number | null;
    late_night_minutes: number | null;
    unlocks: number | null;
  }>;
  nutrition: Array<{ calories: number | null; protein: number | null }>;
  workouts: Array<{ workout_day: string }>;
  scores: Array<{ day_score: number | null }>;
  tasksDone: number;
  tasksTotal: number;
  habitCount: number;
  spendPln: number;
}

export function buildWeekSnapshot(input: SnapshotInputs): ReviewWeekSnapshot {
  const nutDays = input.nutrition.filter((n) => (n.calories ?? 0) > 0);
  const saunas = input.workouts.filter((w) => w.workout_day.toLowerCase().startsWith('sauna')).length;
  const workouts = input.workouts.length - saunas;

  return {
    sleepAvgH: mean(input.oura.flatMap((o) => (o.total_sleep_hours != null ? [o.total_sleep_hours] : []))),
    hrvAvg: meanInt(input.oura.flatMap((o) => (o.hrv_avg != null ? [o.hrv_avg] : []))),
    rhrAvg: meanInt(input.oura.flatMap((o) => (o.rhr_avg != null ? [o.rhr_avg] : []))),
    readinessAvg: meanInt(input.oura.flatMap((o) => (o.readiness_score != null ? [o.readiness_score] : []))),
    sleepScoreAvg: meanInt(input.oura.flatMap((o) => (o.sleep_score != null ? [o.sleep_score] : []))),
    stepsAvg: meanInt(input.oura.flatMap((o) => (o.steps != null && o.steps > 0 ? [o.steps] : []))),
    caloriesAvg: meanInt(nutDays.flatMap((n) => (n.calories != null ? [n.calories] : []))),
    proteinAvg: meanInt(nutDays.flatMap((n) => (n.protein != null ? [n.protein] : []))),
    workouts,
    saunas,
    phoneAvgMin: meanInt(input.phone.flatMap((p) => (p.total_minutes != null ? [p.total_minutes] : []))),
    lateNightAvgMin: meanInt(input.phone.flatMap((p) => (p.late_night_minutes != null ? [p.late_night_minutes] : []))),
    unlocksAvg: meanInt(input.phone.flatMap((p) => (p.unlocks != null ? [p.unlocks] : []))),
    habitCount: input.habitCount,
    tasksPct: input.tasksTotal > 0 ? Math.round((input.tasksDone / input.tasksTotal) * 100) : null,
    dayScoreAvg: mean(input.scores.flatMap((s) => (s.day_score != null ? [s.day_score] : []))),
    spendPln: Math.round(input.spendPln),
  };
}

export function buildDietSummary(
  weekStart: string,
  nutritionRows: Array<{ date: string; calories: number | null; protein: number | null; avg_food_quality: number | null }>,
  foodEntries: Array<{ date: string; name: string; amount: string | null; calories: number | null; protein: number | null }>,
): ReviewDietSummary | undefined {
  const byDate = new Map(nutritionRows.map((r) => [r.date, r]));
  const days: ReviewDietDay[] = Array.from({ length: 7 }, (_, i) => {
    const date = shiftDateStr(weekStart, i);
    const row = byDate.get(date);
    const kcal = row?.calories != null && row.calories > 0 ? Math.round(row.calories) : null;
    const protein = row?.protein != null && row.protein > 0 ? Math.round(row.protein) : null;
    const quality = row?.avg_food_quality != null && row.avg_food_quality > 0 ? Math.round(row.avg_food_quality * 10) / 10 : null;
    return { date, calories: kcal, protein, quality };
  });

  const logged = days.filter((d) => d.calories != null);
  if (logged.length === 0 && foodEntries.length === 0) return undefined;

  const isWeekend = (date: string) => {
    const dow = new Date(`${date}T12:00:00Z`).getUTCDay();
    return dow === 0 || dow === 6;
  };
  const summarize = (list: ReviewDietDay[]) => ({
    count: list.length,
    avgCalories: meanInt(list.flatMap((d) => (d.calories != null ? [d.calories] : []))),
    avgProtein: meanInt(list.flatMap((d) => (d.protein != null ? [d.protein] : []))),
    avgQuality: mean(list.flatMap((d) => (d.quality != null ? [d.quality] : []))),
  });

  const grouped = new Map<string, { name: string; count: number; totalProtein: number; totalCalories: number }>();
  for (const e of foodEntries) {
    const rawName = e.name.trim();
    if (!rawName) continue;
    const key = rawName.toLowerCase();
    const cur = grouped.get(key) ?? { name: rawName, count: 0, totalProtein: 0, totalCalories: 0 };
    grouped.set(key, {
      name: cur.name,
      count: cur.count + 1,
      totalProtein: cur.totalProtein + Math.round(e.protein ?? 0),
      totalCalories: cur.totalCalories + Math.round(e.calories ?? 0),
    });
  }
  const topFoundations = [...grouped.values()]
    .sort((a, b) => b.totalProtein - a.totalProtein || b.count - a.count)
    .slice(0, 5);

  return {
    avgCalories: meanInt(logged.map((d) => d.calories!)),
    avgProtein: meanInt(logged.flatMap((d) => (d.protein != null ? [d.protein] : []))),
    avgQuality: mean(logged.flatMap((d) => (d.quality != null ? [d.quality] : []))),
    weekday: summarize(logged.filter((d) => !isWeekend(d.date))),
    weekend: summarize(logged.filter((d) => isWeekend(d.date))),
    topFoundations,
    days,
    entries: foodEntries.map((e) => ({
      date: e.date,
      name: e.name,
      amount: e.amount,
      calories: e.calories != null ? Math.round(e.calories) : null,
      protein: e.protein != null ? Math.round(e.protein) : null,
    })),
  };
}
