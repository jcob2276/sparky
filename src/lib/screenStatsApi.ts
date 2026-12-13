import { useQuery } from '@tanstack/react-query';
import { supabase } from './supabase';
import { fetchDailyWinTasks } from './dailyWinTasksApi';
import { getTodayWarsaw, shiftDateStr } from './date';

export function useDayHistory(userId: string, days: number) {
  const today = getTodayWarsaw();
  return useQuery({
    queryKey: ['day-history', userId, today, days],
    queryFn: async () => {
      const result = await fetchDailyWinTasks(userId, { from: shiftDateStr(today, -days), to: today, ascending: true });
      if (result.error) throw new Error(result.error.message);
      return result.data ?? [];
    },
    staleTime: 1000 * 60 * 5,
  });
}

export function useNights(userId: string) {
  const today = getTodayWarsaw();
  return useQuery({
    queryKey: ['nights', userId, today],
    queryFn: async () => {
      const { data, error } = await supabase.from('oura_daily_summary')
        .select('date, total_sleep_hours, steps')
        .eq('user_id', userId)
        .gte('date', shiftDateStr(today, -35))
        .lte('date', today);
      if (error) throw new Error(error.message);
      return data ?? [];
    },
    staleTime: 1000 * 60 * 5,
  });
}

/** Średnie kcal i białko z dni z wpisem w ostatnich 7 pełnych dniach (bez dzisiejszego). */
export function useWeekFood(userId: string) {
  const today = getTodayWarsaw();
  return useQuery({
    queryKey: ['week-food', userId, today],
    queryFn: async () => {
      const { data, error } = await supabase.from('daily_nutrition')
        .select('calories, protein')
        .eq('user_id', userId)
        .gte('date', shiftDateStr(today, -7))
        .lt('date', today);
      if (error) throw new Error(error.message);
      const logged = (data ?? []).filter((row) => (row.calories ?? 0) > 0);
      const average = (field: 'calories' | 'protein') => Math.round(logged.reduce((sum, row) => sum + (row[field] ?? 0), 0) / logged.length);
      return logged.length ? { days: logged.length, calories: average('calories'), protein: average('protein') } : null;
    },
    staleTime: 1000 * 60 * 5,
  });
}
