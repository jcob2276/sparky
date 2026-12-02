import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getTodayWarsaw, shiftDateStr } from '../../../../lib/date';
import { supabase } from '../../../../lib/supabase';
import { EXPERIMENT_DAYS, evaluateLateMealExperiment, type LateMealExperimentStatus } from '../../../../lib/health/lateMealExperiment';
import { warsawMinute } from './useLateMealSleep';

interface ExperimentState {
  id: string;
  startDate: string;
  endDate: string;
  status: LateMealExperimentStatus;
}

export interface LateMealExperimentApi {
  experiment: ExperimentState | null;
  start: () => Promise<void>;
  stop: (outcome: 'finished' | 'abandoned') => Promise<void>;
}

/** Aktywny eksperyment „14 dni bez jedzenia po 21:00” z postępem liczonym z wpisów jedzenia i snu. */
export function useLateMealExperiment(userId: string | undefined): LateMealExperimentApi {
  const queryClient = useQueryClient();
  const key = ['late-meal-experiment', userId];
  const { data } = useQuery({
    queryKey: key,
    enabled: Boolean(userId),
    staleTime: 10 * 60_000,
    queryFn: async (): Promise<ExperimentState | null> => {
      const { data: rows, error } = await supabase
        .from('self_experiments')
        .select('id, start_date, end_date')
        .eq('user_id', userId!)
        .eq('kind', 'late_meal')
        .eq('status', 'active')
        .order('start_date', { ascending: false })
        .limit(1);
      if (error) throw error;
      const row = rows?.[0];
      if (!row) return null;
      const since = shiftDateStr(row.start_date, -31);
      const [food, sleep] = await Promise.all([
        supabase.from('daily_food_entries').select('date, logged_at').eq('user_id', userId!).gte('date', row.start_date),
        supabase.from('oura_daily_summary').select('date, deep_sleep_hours').eq('user_id', userId!).gte('date', since),
      ]);
      if (food.error) throw food.error;
      if (sleep.error) throw sleep.error;
      const lastMeal: Record<string, number> = {};
      for (const e of food.data ?? []) {
        const minute = e.logged_at ? warsawMinute(e.logged_at) : null;
        if (minute != null) lastMeal[e.date] = Math.max(lastMeal[e.date] ?? 0, minute);
      }
      const deep: Record<string, number> = {};
      for (const s of sleep.data ?? []) if (s.deep_sleep_hours != null) deep[s.date] = Number(s.deep_sleep_hours);
      const status = evaluateLateMealExperiment({ today: getTodayWarsaw(), startDate: row.start_date, endDate: row.end_date, lastMealByDate: lastMeal, deepSleepByDate: deep });
      return { id: row.id, startDate: row.start_date, endDate: row.end_date, status };
    },
  });
  const start = useCallback(async () => {
    if (!userId) return;
    const today = getTodayWarsaw();
    const { error } = await supabase.from('self_experiments').insert({ user_id: userId, kind: 'late_meal', start_date: today, end_date: shiftDateStr(today, EXPERIMENT_DAYS - 1) });
    if (error) throw error;
    await queryClient.invalidateQueries({ queryKey: key });
  }, [userId, queryClient]); // eslint-disable-line react-hooks/exhaustive-deps
  const stop = useCallback(async (outcome: 'finished' | 'abandoned') => {
    if (!data) return;
    const { error } = await supabase.from('self_experiments').update({ status: outcome }).eq('id', data.id);
    if (error) throw error;
    await queryClient.invalidateQueries({ queryKey: key });
  }, [data, queryClient]); // eslint-disable-line react-hooks/exhaustive-deps
  return { experiment: data ?? null, start, stop };
}
