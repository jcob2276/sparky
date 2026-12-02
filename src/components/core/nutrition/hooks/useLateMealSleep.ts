import { useQuery } from '@tanstack/react-query';
import { getTodayWarsaw, shiftDateStr } from '../../../../lib/date';
import { supabase } from '../../../../lib/supabase';
import { analyzeLateMealSleep, type LateMealSleepResult, type MealDay } from '../../../../lib/health/lateMealSleep';

const DAYS = 90;
export const warsawMinute = (iso: string): number | null => {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Warsaw', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(iso));
  const hour = Number(parts.find((p) => p.type === 'hour')?.value);
  const minute = Number(parts.find((p) => p.type === 'minute')?.value);
  return Number.isFinite(hour) && Number.isFinite(minute) ? hour * 60 + minute : null;
};

/** Późna kolacja a głęboki sen z ostatnich 90 dni; null, dopóki jest za mało nocy do porównania. */
export function useLateMealSleep(userId: string | undefined): LateMealSleepResult | null {
  const { data } = useQuery({
    queryKey: ['late-meal-sleep', userId],
    enabled: Boolean(userId),
    staleTime: 60 * 60_000,
    queryFn: async () => {
      const since = shiftDateStr(getTodayWarsaw(), -DAYS);
      const [food, sleep] = await Promise.all([
        supabase.from('daily_food_entries').select('date, logged_at').eq('user_id', userId!).gte('date', since),
        supabase.from('oura_daily_summary').select('date, deep_sleep_hours').eq('user_id', userId!).gte('date', since),
      ]);
      if (food.error) throw food.error;
      if (sleep.error) throw sleep.error;
      const last = new Map<string, number>();
      for (const row of food.data ?? []) {
        const minute = row.logged_at ? warsawMinute(row.logged_at) : null;
        if (minute == null) continue;
        last.set(row.date, Math.max(last.get(row.date) ?? 0, minute));
      }
      const days: MealDay[] = [...last].map(([date, lastMealMinute]) => ({ date, lastMealMinute }));
      const deep: Record<string, number> = {};
      for (const row of sleep.data ?? []) if (row.deep_sleep_hours != null) deep[row.date] = Number(row.deep_sleep_hours);
      return analyzeLateMealSleep(days, deep);
    },
  });
  return data ?? null;
}
