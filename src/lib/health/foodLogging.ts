import { getWarsawHour } from '../../lib/date';
import { supabase } from '../supabase'
import { invokeEdge } from '../supabase'
import { TIMEOUTS } from '../constants'
import { confirmMealCapture } from './nutritionTrackerApi'
import { scheduleNutritionRefresh } from './nutritionSideEffects'
import { pendingCaptureId, settleCaptures } from './pendingCaptureIds'
import type { MicronutrientSources } from '@vanguard/domain'
import type { MacroSource } from './foodTrust'
import { recordEstimateFeedback } from './estimateFeedbackApi'
import { confirmIfRecentDuplicate } from './recentDuplicate'

export const MEAL_TYPES = [
  { id: 'breakfast', label: 'Śniadanie' },
  { id: 'lunch', label: 'Obiad' },
  { id: 'dinner', label: 'Kolacja' },
  { id: 'snack', label: 'Przekąska' },
] as const

export type MealTypeId = (typeof MEAL_TYPES)[number]['id']

interface FoodParseMeta {
  macroSource: MacroSource
  micronutrientSources?: MicronutrientSources
  /** Przy kopii wpisu: niepewność oryginału, od której kopia nie może być lepsza. */
  priorUncertaintyPct?: number
  matchScore?: number
  matchedName?: string
  dataSource?: string
  parserVersion: string
  quantity?: number
  unit?: string
  explicitGrams?: boolean
  defaultGrams?: number
  baseGrams?: number
  baseCalories?: number
  baseProtein?: number
  baseCarbs?: number
  baseFat?: number
  baseFiber?: number
  baseSugar?: number
  baseSaturatedFat?: number
  baseSalt?: number
  warnings?: string[]
  validationStatus?: 'accepted' | 'review'
}

export interface ParsedFoodItem {
  name: string
  grams: number
  calories: number
  protein: number
  carbs: number
  fat: number
  fiber?: number
  sugar?: number
  saturatedFat?: number
  /** Sól w gramach dla całej porcji. */
  salt?: number
  confidence: 'high' | 'medium' | 'low'
  source: 'llm' | 'database' | 'library'
  assumptions?: string[]
  parseMeta?: FoodParseMeta
}

export interface TodayNutritionSnapshot {
  calories: number
  protein: number
  carbs?: number | null
  fat?: number | null
  targetKcal: number | null
  targetProtein: number | null
  avgFoodQuality: number | null
  foodQualityAnalysis: string | null
}

export * from './foodFavorites'

export function defaultMealType(): MealTypeId {
  const hour = getWarsawHour()
  if (hour < 11) return 'breakfast'
  if (hour < 16) return 'lunch'
  if (hour < 21) return 'dinner'
  return 'snack'
}

export async function parseFoodNL(text: string, userId: string, _accessToken: string): Promise<ParsedFoodItem[]> {
  let json: { items?: ParsedFoodItem[] }
  try {
    json = await invokeEdge('parse-food-nl', {
      body: { text: text.trim(), userId, clientTime: new Date().toISOString() },
      signal: AbortSignal.timeout(TIMEOUTS.llmHeavy),
    }) as { items?: ParsedFoodItem[] }
  } catch (e: unknown) {
    const msg = e instanceof Error ? (e as Error).message : String(e)
    if (/timed out|timeout|abort/i.test(msg)) {
      throw new Error('Parsowanie trwało za długo — spróbuj ponownie za chwilę.', { cause: e })
    }
    throw e
  }
  return json.items ?? []
}

export function needsReview(items: ParsedFoodItem[]): boolean {
  if (!items.length) return false
  return items.some((i) => i.confidence !== 'high')
}

export async function saveParsedFoodItems(
  userId: string,
  items: ParsedFoodItem[],
  opts: { date: string; mealType: string; mealGroupId?: string },
): Promise<boolean> {
  // Ten sam produkt zapisany przed chwilą (np. podwójne stuknięcie): pytamy, zanim powstanie duplikat.
  if (!await confirmIfRecentDuplicate(userId, opts.date, items.map((item) => item.name))) return false
  // Bez jawnego mealGroupId ID trzymamy do sukcesu: ten sam tekst/posiłek ponowiony po błędzie nie dubluje zapisu.
  const captureKey = opts.mealGroupId ? null : ['text', userId, opts.date, opts.mealType,
    items.map((item) => `${item.name}:${item.grams}`).join(',')].join('|')
  await confirmMealCapture({
    userId,
    date: opts.date,
    mealType: opts.mealType,
    source: 'text',
    items: items.map((item, index) => ({ ...item, id: `text-${index + 1}` })),
    captureId: opts.mealGroupId ?? pendingCaptureId(captureKey as string),
  })
  if (captureKey) settleCaptures([captureKey])
  return true
}

export async function saveFoodCorrection(
  userId: string,
  queryName: string,
  correctedGrams: number,
  correctedName?: string | null,
): Promise<void> {
  const { error } = await supabase.rpc('save_food_correction', {
    p_user_id: userId,
    p_query_name: queryName,
    p_corrected_grams: correctedGrams,
    p_corrected_name: correctedName ?? undefined,
  })
  if (error) throw error
}

export async function updateFoodEntry(
  userId: string,
  entryId: string,
  entry: {
    name?: string;
    calories: number;
    protein: number;
    carbs?: number | null;
    fat?: number | null;
    meal_type: string;
    amount: string;
  }
): Promise<void> {
  const { data: existing } = await supabase
    .from('daily_food_entries')
    .select('date,name,amount,calories,protein,carbs,fat,meal_group_id,parse_meta')
    .eq('id', entryId)
    .eq('user_id', userId)
    .maybeSingle();
  const { error } = await supabase.rpc('update_food_entry', {
    p_user_id: userId,
    p_entry_id: entryId,
    p_entry: entry,
  });
  if (error) throw error;
  if (existing?.date) scheduleNutritionRefresh(userId, existing.date);
  if (existing) {
    void recordEstimateFeedback(userId, entryId, existing, {
      amount: entry.amount, calories: entry.calories, protein: entry.protein, carbs: entry.carbs ?? null, fat: entry.fat ?? null,
    });
  }
}

/** Gives a single entry a meal group, so a photo can be attached to it. */
export async function assignEntryMealGroup(userId: string, entryId: string, mealGroupId: string): Promise<void> {
  const { error } = await supabase
    .from('daily_food_entries')
    .update({ meal_group_id: mealGroupId })
    .eq('id', entryId)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function removeFoodEntry(userId: string, entryId: string): Promise<void> {
  const { data: existing } = await supabase
    .from('daily_food_entries')
    .select('date')
    .eq('id', entryId)
    .eq('user_id', userId)
    .maybeSingle();
  const { error } = await supabase.rpc('remove_food_entry', {
    p_user_id: userId,
    p_entry_id: entryId,
  });
  if (error) throw error;
  if (existing?.date) scheduleNutritionRefresh(userId, existing.date);
}

export function confidenceLabel(item: ParsedFoodItem): string | null {
  if (item.source === 'library' || item.source === 'database') return 'baza'
  if (item.confidence === 'high') return 'ok'
  if (item.confidence === 'low' || item.confidence === 'medium') return 'sprawdź'
  return null
}
