import { useQuery } from '@tanstack/react-query';
import { supabase } from './supabase';
import { fetchDailyWinTasksForDay } from './dailyWinTasksApi';
import { getTodayWarsaw, getWeekStartWarsaw } from './date';
import { syncCalendar } from './syncApi';
import type { Tables } from './database.types';

type TodayWinRow = Tables<'daily_wins'> & { daily_win_tasks?: Tables<'daily_win_tasks'>[] };

export interface DashboardData {
  weeklyCalories: number;
  todayWin: TodayWinRow | null;
}

import { dashboardKeys } from './queryKeys';

/**
 * Dashboard czyta wyłącznie żywe źródła: nocny cache world state nie może przesłonić
 * dzisiejszych zmian, a błąd odczytu nie może udawać zera.
 */
async function fetchDashboardData(userId: string): Promise<DashboardData> {
  const today = getTodayWarsaw();
  const [day, week] = await Promise.all([
    fetchDailyWinTasksForDay(userId, today),
    supabase.from('daily_nutrition').select('calories').eq('user_id', userId)
      .gte('date', getWeekStartWarsaw(today)).lte('date', today),
  ]);
  if (day.error) throw day.error;
  if (week.error) throw week.error;

  return {
    weeklyCalories: (week.data ?? []).reduce((sum, row) => sum + (Number(row.calories) || 0), 0),
    todayWin: day.data,
  };
}

/**
 * Custom React Query hook for accessing dashboard data
 */
export function useDashboardQuery(userId: string | null, enabled = true) {
  return useQuery({
    queryKey: dashboardKeys.main(userId || ''),
    queryFn: () => fetchDashboardData(userId || ''),
    enabled: !!userId && enabled,
    staleTime: 1000 * 30,
  });
}

/**
 * Fetch the start time of the last calendar event to check sync status
 */
export async function getLastCalendarEventStartTime(userId: string): Promise<string | null> {
  const { data } = await supabase
    .from('vanguard_calendar')
    .select('start_time')
    .eq('user_id', userId)
    .lte('start_time', new Date().toISOString())
    .order('start_time', { ascending: false })
    .limit(1)
    .maybeSingle();

  return data?.start_time ?? null;
}

/**
 * Triggers calendar synchronization for the user
 */
export async function syncUserCalendar(userId: string): Promise<void> {
  await syncCalendar(userId);
}

/**
 * Record user view navigation event into view_events table
 */
export async function recordViewEvent(userId: string, viewName: string): Promise<void> {
  const { error } = await supabase
    .from('view_events')
    .insert({ user_id: userId, view_name: viewName });
  if (error) throw error;
}

