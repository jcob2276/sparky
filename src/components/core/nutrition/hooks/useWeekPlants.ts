import { useQuery } from '@tanstack/react-query';
import { getWeekStartWarsaw, shiftDateStr } from '../../../../lib/date';
import { supabase } from '../../../../lib/supabase';
import { countPlants } from '../../../../lib/health/plantFoods';

/** Różne rośliny z wpisów bieżącego tygodnia (poniedziałek–niedziela), rozpoznane po nazwach. */
export function useWeekPlants(userId: string | undefined, date: string): string[] | null {
  const weekStart = getWeekStartWarsaw(date);
  const { data } = useQuery({
    queryKey: ['week-plants', userId, weekStart],
    enabled: Boolean(userId),
    staleTime: 2 * 60_000,
    queryFn: async () => {
      const { data: rows, error } = await supabase
        .from('daily_food_entries')
        .select('name')
        .eq('user_id', userId!)
        .gte('date', weekStart)
        .lte('date', shiftDateStr(weekStart, 6));
      if (error) throw error;
      return countPlants((rows ?? []).map((row) => row.name));
    },
  });
  return data ?? null;
}
