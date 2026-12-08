import type { ParsedFoodItem } from './foodLogging';

export type NutritionDayCompleteness = 'complete' | 'partial' | 'unknown';

export interface GuidedQuestionOption {
  id: string;
  label: string;
  grams?: number;
  calories?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
  fiber?: number;
  sugar?: number;
}

export interface GuidedQuestion {
  id: string;
  prompt: string;
  impactKcal: number;
  options: GuidedQuestionOption[];
  itemId?: string;
}

export interface MealDraftItem extends ParsedFoodItem {
  id: string;
  questionCandidates?: GuidedQuestion[];
}

const scaleMacro = (value: number | undefined, scale: number) => value == null
  ? undefined
  : Math.round(value * scale * 10) / 10;

export function applyGuidedAnswer<T extends MealDraftItem>(
  items: T[],
  question: GuidedQuestion,
  option: GuidedQuestionOption,
): T[] {
  if (option.id === 'unknown' || !question.itemId) return items;
  return items.map((item) => {
    if (item.id !== question.itemId) return item;
    const hasGrams = option.grams != null && option.grams > 0;
    const hasCalories = option.calories != null && option.calories >= 0;
    const hasExactMacros = [option.protein, option.carbs, option.fat, option.fiber, option.sugar]
      .some((value) => value != null && value >= 0);
    if (!hasGrams && !hasCalories && !hasExactMacros) return item;

    const grams = hasGrams ? Math.max(1, Math.round(option.grams!)) : item.grams;
    const portionScale = grams / Math.max(1, item.grams);
    const macroScale = hasCalories
      ? option.calories! / Math.max(1, item.calories)
      : portionScale;
    const exactOrScaled = (exact: number | undefined, current: number | undefined) => exact != null
      ? Math.round(Math.max(0, exact) * 10) / 10
      : scaleMacro(current, macroScale);

    return {
      ...item,
      grams,
      calories: hasCalories ? Math.round(option.calories!) : Math.round(item.calories * portionScale),
      protein: exactOrScaled(option.protein, item.protein) ?? 0,
      carbs: exactOrScaled(option.carbs, item.carbs) ?? 0,
      fat: exactOrScaled(option.fat, item.fat) ?? 0,
      fiber: exactOrScaled(option.fiber, item.fiber),
      sugar: exactOrScaled(option.sugar, item.sugar),
      // Nasycone i sól nie mają pola w odpowiedzi, więc zawsze idą za zmianą porcji/energii (wcześniej zostawały stare).
      saturatedFat: scaleMacro(item.saturatedFat, macroScale),
      salt: item.salt == null ? undefined : Math.round(item.salt * macroScale * 100) / 100,
    } as T;
  });
}

/**
 * Zastosowanie odpowiedzi na pytanie doprecyzowujące i usunięcie go ze szkicu, żeby nie wracało.
 * Odpowiedź „nie wiem” niczego nie zmienia w liczbach, ale pytanie też znika.
 */
export function answerGuidedQuestion<T extends MealDraftItem>(
  items: T[],
  question: GuidedQuestion,
  option: GuidedQuestionOption,
): T[] {
  return applyGuidedAnswer(items, question, option).map((item) => (
    item.questionCandidates?.some((candidate) => candidate.id === question.id)
      ? { ...item, questionCandidates: item.questionCandidates.filter((candidate) => candidate.id !== question.id) }
      : item
  ));
}

export function selectGuidedQuestions(
  items: MealDraftItem[],
  limit = 3,
): GuidedQuestion[] {
  const byId = new Map<string, GuidedQuestion>();
  for (const item of items) {
    for (const question of item.questionCandidates ?? []) {
      const candidate = { ...question, itemId: question.itemId ?? item.id };
      const current = byId.get(candidate.id);
      if (!current || candidate.impactKcal > current.impactKcal) {
        byId.set(candidate.id, candidate);
      }
    }
  }
  return [...byId.values()]
    .filter((question) => Number.isFinite(question.impactKcal) && question.impactKcal > 0)
    .sort((a, b) => b.impactKcal - a.impactKcal || a.id.localeCompare(b.id))
    .slice(0, Math.min(3, Math.max(0, limit)));
}

function normalizeFingerprintPart(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ł/gi, (letter) => (letter === 'Ł' ? 'L' : 'l'))
    .toLocaleLowerCase('pl')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function buildMealFingerprint(items: MealDraftItem[]): string {
  return [...new Set(items.map((item) => normalizeFingerprintPart(item.name)).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'pl'))
    .join('|');
}
