import { invokeEdge } from '../supabase';

export interface SavedMealPrep {
  prepMinutes: number;
  steps: string[];
}

export interface SavedMealPrepRequest {
  id: string;
  name: string;
  items: { name: string; grams: number }[];
}

/** Kroki przygotowania dla zapisanych dań. Model nie zmienia składników ani dziennika. */
export async function fetchSavedMealPreps(meals: SavedMealPrepRequest[]): Promise<Record<string, SavedMealPrep>> {
  const result = await invokeEdge('vanguard-nutrition-coach', {
    body: { action: 'describe_saved_meals', meals },
  });
  if (!result.success || !Array.isArray(result.preps)) throw new Error('brak kroków');
  const map: Record<string, SavedMealPrep> = {};
  for (const row of result.preps) {
    if (!row || typeof row.id !== 'string' || typeof row.prepMinutes !== 'number' || !Array.isArray(row.steps)) continue;
    const steps = row.steps.filter((step): step is string => typeof step === 'string' && step.length > 0);
    if (steps.length === 0) continue;
    map[row.id] = { prepMinutes: row.prepMinutes, steps };
  }
  if (Object.keys(map).length === 0) throw new Error('brak kroków');
  return map;
}
