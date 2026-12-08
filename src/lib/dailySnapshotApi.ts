import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from './supabase';
import { shiftDateStr } from './date';
import { upsertDailyReconciliationScore } from './shutdownApi';

export interface DailySnapshotData {
  /** Data wiersza z Domknięcia dnia, z którego pochodzą bloker i kronika (dziś albo wczoraj). */
  date: string | null;
  /** Ocena dzisiejszego dnia; wczorajsza nie udaje dzisiejszej. */
  dayScore: number | null;
  midday: { status: string | null; blocker: string | null } | null;
  weekDays: { date: string; scored: boolean }[];
  eveningExtraction: string | null;
}

const dailySnapshotKeys = {
  all: ['dailySnapshot'] as const,
  forUser: (userId: string, today: string) => [...dailySnapshotKeys.all, userId, today] as const,
};

export async function fetchDailySnapshot(userId: string, today: string): Promise<DailySnapshotData> {
  const yesterday = shiftDateStr(today, -1);
  const ago14 = shiftDateStr(today, -14);

  const [recRes, historyRes] = await Promise.all([
    supabase
      .from('daily_reconciliations')
      .select('date, day_score, midday_status, midday_blocker, evening_extraction')
      .eq('user_id', userId)
      .in('date', [today, yesterday])
      .order('date', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('daily_reconciliations')
      .select('date, day_score')
      .eq('user_id', userId)
      .gte('date', ago14)
      .order('date', { ascending: false }),
  ]);
  if (recRes.error) throw recRes.error;
  if (historyRes.error) throw historyRes.error;

  const rec = recRes.data;
  const history = historyRes.data ?? [];

  const midday = (rec?.midday_status || rec?.midday_blocker)
    ? { status: rec.midday_status, blocker: rec.midday_blocker }
    : null;

  const scoredDates = new Set(history.filter(row => row.day_score != null).map(row => row.date));
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const date = shiftDateStr(today, i - 6);
    return { date, scored: scoredDates.has(date) };
  });

  const raw = rec?.evening_extraction ?? null;
  const eveningExtraction: string | null = typeof raw === 'string' ? raw : null;

  return {
    date: rec?.date ?? null,
    dayScore: rec?.date === today ? rec.day_score ?? null : null,
    midday,
    weekDays,
    eveningExtraction,
  };
}

export function useDailySnapshotQuery(userId: string | undefined, today: string) {
  return useQuery({
    queryKey: dailySnapshotKeys.forUser(userId || '', today),
    queryFn: () => fetchDailySnapshot(userId as string, today),
    enabled: !!userId,
  });
}

export function useSaveDayScoreMutation(userId: string | undefined, today: string) {
  const queryClient = useQueryClient();
  const queryKey = dailySnapshotKeys.forUser(userId || '', today);

  return useMutation({
    mutationFn: async (score: number) => {
      if (!userId) throw new Error('Missing userId');
      await upsertDailyReconciliationScore(userId, today, score);
      return score;
    },
    onMutate: async (score) => {
      if (!userId) return;
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<DailySnapshotData>(queryKey);
      queryClient.setQueryData<DailySnapshotData | undefined>(
        queryKey,
        (prev) => (prev ? { ...prev, dayScore: score } : prev),
      );
      return { previous };
    },
    onError: (err, _score, context) => {
      console.warn('[DailySnapshotCard] saveScore failed:', err instanceof Error ? err.message : err);
      if (context?.previous) queryClient.setQueryData(queryKey, context.previous);
    },
  });
}
