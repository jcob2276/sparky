import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getTodayWarsaw } from '../../../../lib/date';
import { fetchNutritionDayContext } from '../../../../lib/health/nutritionContext';
import type { DayGap } from '../../../../lib/recipes/recipeDayPlan';
import { useSession } from '../../../../store/useStore';

export function useRecipeDayGap(userId: string | undefined) {
  const session = useSession();
  const date = getTodayWarsaw();
  const query = useQuery({
    queryKey: ['nutrition-context', userId, date],
    queryFn: () => fetchNutritionDayContext(userId!, date, session?.access_token),
    enabled: Boolean(userId),
  });
  const gap = useMemo((): DayGap | null => {
    const ctx = query.data;
    if (!ctx || ctx.targetProtein == null || ctx.targetKcal == null) return null;
    return {
      remainingKcal: Math.round(ctx.targetKcal - ctx.calories),
      remainingProtein: Math.round(ctx.targetProtein - ctx.protein),
    };
  }, [query.data]);
  return {
    gap,
    loading: query.isLoading,
    missingTarget: query.isSuccess && gap == null,
    failed: query.isError,
  };
}
