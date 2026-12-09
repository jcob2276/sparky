import { fetchDailyWinTasks } from '../dailyWinTasksApi';
import { supabase } from '../supabase';
import { type DueReview } from './reviewCycle';
import type { ReviewMonthStats } from './reviewCycle.types';
import { buildExpenses, buildTasks } from './reviewWeekContext.data';
import { buildReviewDays } from './reviewWeekDays';
import { buildWeekSnapshot } from './reviewWeekWoW';
import { shiftDateStr } from '../date';

const MONTH_DAYS = 28;

/** Te same źródła co przegląd tygodnia, ale na 56 dni: miesiąc i poprzednie 28 dni do porównania. */
function fetchMonthSources(userId: string, periodStart: string, periodEnd: string) {
  const from = shiftDateStr(periodStart, -MONTH_DAYS);
  return Promise.all([
    fetchDailyWinTasks(userId, { from, to: periodEnd, ascending: true }),
    supabase.from('daily_reconciliations').select('date, day_score').eq('user_id', userId).gte('date', from).lte('date', periodEnd),
    supabase
      .from('oura_daily_summary')
      .select('date, total_sleep_hours, deep_sleep_hours, rem_sleep_hours, bedtime_timestamp, bedtime_end_timestamp, sleep_score, readiness_score, sleep_efficiency, hrv_avg, rhr_avg, steps')
      .eq('user_id', userId)
      .gte('date', from)
      .lte('date', periodEnd),
    supabase.from('phone_usage_daily').select('date, total_minutes, late_night_minutes, unlocks').eq('user_id', userId).gte('date', from).lte('date', periodEnd),
    supabase.from('daily_nutrition').select('date, calories, protein').eq('user_id', userId).gte('date', from).lte('date', periodEnd),
    supabase.from('workout_sessions').select('date, workout_day').eq('user_id', userId).gte('date', from).lte('date', periodEnd),
    supabase.from('habit_logs').select('date').eq('user_id', userId).gte('date', from).lte('date', periodEnd),
    supabase
      .from('bank_transactions')
      .select('id, amount, booking_date, category, counterparty_name, remittance')
      .eq('user_id', userId)
      .eq('direction', 'debit')
      .gte('booking_date', from)
      .lte('booking_date', periodEnd),
    supabase
      .from('finance_transactions')
      .select('id, amount, transaction_date, category, note')
      .eq('user_id', userId)
      .eq('kind', 'expense')
      .is('bank_transaction_id', null)
      .gte('transaction_date', from)
      .lte('transaction_date', periodEnd),
  ]);
}

type Sources = Awaited<ReturnType<typeof fetchMonthSources>>;
type Rows<I extends number> = NonNullable<Sources[I]['data']>;

export interface MonthRows {
  wins: Rows<0>;
  scores: Rows<1>;
  sleep: Rows<2>;
  phone: Rows<3>;
  nutrition: Rows<4>;
  workouts: Rows<5>;
  habits: Rows<6>;
  bank: Rows<7>;
  cash: Rows<8>;
}

const inRange = (from: string, to: string) => (date: string | null | undefined) => Boolean(date && date >= from && date <= to);

function slice(rows: MonthRows, from: string, to: string): MonthRows {
  const ok = inRange(from, to);
  return {
    wins: rows.wins.filter((r) => ok(r.date)),
    scores: rows.scores.filter((r) => ok(r.date)),
    sleep: rows.sleep.filter((r) => ok(r.date)),
    phone: rows.phone.filter((r) => ok(r.date)),
    nutrition: rows.nutrition.filter((r) => ok(r.date)),
    workouts: rows.workouts.filter((r) => ok(r.date)),
    habits: rows.habits.filter((r) => ok(r.date)),
    bank: rows.bank.filter((r) => ok(r.booking_date)),
    cash: rows.cash.filter((r) => ok(r.transaction_date)),
  };
}

function snapshotOf(rows: MonthRows) {
  const tasks = buildTasks(rows.wins);
  const expenses = buildExpenses(rows.bank, rows.cash);
  return {
    tasks,
    expenses,
    snapshot: buildWeekSnapshot({
      oura: rows.sleep,
      phone: rows.phone,
      nutrition: rows.nutrition,
      workouts: rows.workouts.map((w) => ({ workout_day: w.workout_day })),
      scores: rows.scores,
      tasksDone: tasks.done.length,
      tasksTotal: tasks.done.length + tasks.missed.length,
      habitCount: rows.habits.length,
      spendPln: expenses.total,
    }),
  };
}

/** Czysta funkcja: z wierszy 56 dni buduje miesiąc, jego 4 tygodnie i poprzednie 28 dni. */
export function buildMonthStats(periodStart: string, rows: MonthRows): ReviewMonthStats {
  const periodEnd = shiftDateStr(periodStart, MONTH_DAYS - 1);
  const cur = slice(rows, periodStart, periodEnd);
  const prev = slice(rows, shiftDateStr(periodStart, -MONTH_DAYS), shiftDateStr(periodStart, -1));
  const month = snapshotOf(cur);

  return {
    days: buildReviewDays(periodStart, { wins: cur.wins, scores: cur.scores, sleep: cur.sleep, phone: cur.phone }, MONTH_DAYS),
    weeks: [0, 1, 2, 3].map((i) => {
      const weekStart = shiftDateStr(periodStart, i * 7);
      return { weekStart, snapshot: snapshotOf(slice(cur, weekStart, shiftDateStr(weekStart, 6))).snapshot };
    }),
    current: month.snapshot,
    previous: snapshotOf(prev).snapshot,
    tasks: month.tasks,
    expenses: { total: Math.round(month.expenses.total), count: month.expenses.count, categories: month.expenses.categories },
  };
}

export async function fetchMonthStats(userId: string, due: Pick<DueReview, 'periodStart' | 'periodEnd'>): Promise<ReviewMonthStats> {
  const results = await fetchMonthSources(userId, due.periodStart, due.periodEnd);
  const failed = results.find((r) => r.error);
  if (failed?.error) throw failed.error;
  const [wins, scores, sleep, phone, nutrition, workouts, habits, bank, cash] = results;
  return buildMonthStats(due.periodStart, {
    wins: wins.data ?? [],
    scores: scores.data ?? [],
    sleep: sleep.data ?? [],
    phone: phone.data ?? [],
    nutrition: nutrition.data ?? [],
    workouts: workouts.data ?? [],
    habits: habits.data ?? [],
    bank: bank.data ?? [],
    cash: cash.data ?? [],
  });
}
