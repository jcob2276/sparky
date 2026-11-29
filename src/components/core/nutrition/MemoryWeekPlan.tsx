import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { planWeekFromMemories, type DayTarget, type PlannedDay } from '@vanguard/domain';
import { fetchMealMemories } from '../../../lib/health/mealMemoryApi';
import { fetchMealPhotoUrls } from '../../../lib/health/mealPhotoStore';
import { fetchSavedMealPreps, type SavedMealPrepRequest } from '../../../lib/health/savedMealPrepApi';
import MemoryWeekPlanView from './MemoryWeekPlanView';

interface Props { userId: string; target: DayTarget; onAiPlan: () => void }

function uniqueMeals(plan: PlannedDay[]): SavedMealPrepRequest[] {
  const seen = new Set<string>();
  const meals: SavedMealPrepRequest[] = [];
  for (const day of plan) {
    for (const meal of day.meals) {
      if (seen.has(meal.memoryId)) continue;
      seen.add(meal.memoryId);
      meals.push({
        id: meal.memoryId,
        name: meal.name,
        items: meal.items.map((item) => ({ name: item.name, grams: item.grams })),
      });
    }
  }
  return meals.slice(0, 12);
}

/** Plan tygodnia z zatwierdzonych posiłków. Widok jest osobno, bo ten plik tylko czyta dane. */
export default function MemoryWeekPlan({ userId, target, onAiPlan }: Props) {
  const [seed, setSeed] = useState(0);
  const { data: memories, isLoading } = useQuery({ queryKey: ['meal-memories', userId], queryFn: () => fetchMealMemories(userId) });
  const { kcal, protein, fat, carbs } = target;
  const plan = useMemo(() => planWeekFromMemories({ kcal, protein, fat, carbs }, memories ?? [], 7, seed), [memories, kcal, protein, fat, carbs, seed]);
  const captureIds = useMemo(() => [...new Set((memories ?? []).flatMap((meal) => meal.sourceCaptureId ? [meal.sourceCaptureId] : []))], [memories]);
  const photoQuery = useQuery({
    queryKey: ['meal-memory-photos', userId, captureIds],
    queryFn: () => fetchMealPhotoUrls(userId, captureIds),
    enabled: captureIds.length > 0,
    staleTime: 30 * 60 * 1000,
  });
  const ownPhotoByMealId = useMemo(() => {
    const urls = photoQuery.data ?? {};
    const map: Record<string, string> = {};
    for (const meal of memories ?? []) {
      if (meal.sourceCaptureId && urls[meal.sourceCaptureId]) map[meal.id] = urls[meal.sourceCaptureId];
    }
    return map;
  }, [memories, photoQuery.data]);
  const meals = useMemo(() => uniqueMeals(plan), [plan]);
  const prepKey = meals.map((meal) => `${meal.id}:${meal.items.map((item) => `${item.name}:${item.grams}`).join(',')}`).join('|');
  const prepQuery = useQuery({
    queryKey: ['saved-meal-prep', prepKey],
    queryFn: () => fetchSavedMealPreps(meals),
    enabled: meals.length > 0,
    staleTime: 24 * 60 * 60 * 1000,
  });

  return (
    <MemoryWeekPlanView
      target={target}
      plan={plan}
      loading={isLoading}
      ownPhotoByMealId={ownPhotoByMealId}
      prepByMealId={prepQuery.data ?? {}}
      prepState={prepQuery.isError ? 'error' : prepQuery.isLoading ? 'loading' : meals.length > 0 ? 'ready' : 'idle'}
      onReshuffle={() => setSeed((value) => value + 1)}
      onAiPlan={onAiPlan}
    />
  );
}
