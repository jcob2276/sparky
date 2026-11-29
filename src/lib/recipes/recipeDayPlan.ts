import type { Recipe } from './recipeTypes';
import { recipeMealType } from './recipeToMealItem';

export type DayMeal = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface DayGap {
  remainingKcal: number;
  remainingProtein: number;
}

export interface DaySlot {
  meal: DayMeal;
  label: string;
  recipe: Recipe;
}

const LABEL: Record<DayMeal, string> = {
  breakfast: 'Śniadanie',
  lunch: 'Obiad',
  dinner: 'Kolacja',
  snack: 'Dopełnienie',
};

function openMeals(now: DayMeal): DayMeal[] {
  if (now === 'breakfast') return ['breakfast', 'lunch', 'dinner'];
  if (now === 'lunch') return ['lunch', 'dinner'];
  return ['dinner'];
}

function mealsFor(gap: DayGap, now: DayMeal): DayMeal[] {
  if (gap.remainingKcal < 500) return [now === 'lunch' ? 'lunch' : now === 'breakfast' ? 'breakfast' : 'dinner'];
  if (gap.remainingKcal >= 1400) return ['breakfast', 'lunch', 'dinner'];
  return openMeals(now);
}

function ofMeal(recipes: readonly Recipe[], meal: DayMeal): Recipe[] {
  return recipes.filter((recipe) => recipeMealType(recipe) === meal);
}

function pick(pool: readonly Recipe[], proteinShare: number, kcalShare: number, used: ReadonlySet<string>): Recipe | null {
  let best: Recipe | null = null;
  let bestScore = Number.NEGATIVE_INFINITY;
  for (const recipe of pool) {
    if (used.has(recipe.id)) continue;
    const proteinGap = Math.abs(recipe.protein - proteinShare) / Math.max(15, proteinShare);
    const over = Math.max(0, recipe.calories - kcalShare * 1.25) / Math.max(180, kcalShare);
    const short = recipe.protein < proteinShare * 0.4 ? 0.45 : 0;
    const score = 1 - Math.min(proteinGap, 1.5) - over - short;
    if (score > bestScore) {
      bestScore = score;
      best = recipe;
    }
  }
  return best;
}

function pickTopUp(recipes: readonly Recipe[], kcalRoom: number): Recipe | null {
  const ceiling = Math.max(kcalRoom + 100, 280);
  const within = recipes.filter((recipe) => recipe.calories <= ceiling && recipe.protein >= 12);
  const lean = within.length > 0 ? within : recipes.filter((recipe) => recipe.calories <= 480);
  const pool = lean.length > 0 ? lean : recipes;
  return [...pool].sort((a, b) => b.protein / Math.max(b.calories, 1) - a.protein / Math.max(a.calories, 1))[0] ?? null;
}

/** Śniadanie, obiad i kolacja dzielą zostające białko i kcal. Wieczorem zostaje kolacja, a przy ciasnym limicie jedno dopełnienie. */
export function proposeEatingDay(recipes: readonly Recipe[], gap: DayGap, now: DayMeal): { slots: DaySlot[]; status: 'plan' | 'closed' | 'empty' } {
  if (gap.remainingProtein <= 8 && gap.remainingKcal <= 120) return { slots: [], status: 'closed' };
  if (gap.remainingKcal <= 150 && gap.remainingProtein > 8) {
    const recipe = pickTopUp(recipes, gap.remainingKcal);
    return recipe ? { slots: [{ meal: 'snack', label: LABEL.snack, recipe }], status: 'plan' } : { slots: [], status: 'empty' };
  }
  const meals = mealsFor(gap, now);
  const used = new Set<string>();
  const slots: DaySlot[] = [];
  const proteinShare = Math.max(gap.remainingProtein, 0) / meals.length;
  const kcalShare = Math.max(gap.remainingKcal, 400) / meals.length;
  for (const meal of meals) {
    const recipe = pick(ofMeal(recipes, meal), proteinShare, kcalShare, used);
    if (!recipe) continue;
    used.add(recipe.id);
    slots.push({ meal, label: LABEL[meal], recipe });
  }
  const proteinLeft = gap.remainingProtein - slots.reduce((sum, slot) => sum + slot.recipe.protein, 0);
  const kcalLeft = gap.remainingKcal - slots.reduce((sum, slot) => sum + slot.recipe.calories, 0);
  if (proteinLeft > 18 && kcalLeft > 140) {
    const snack = pick(ofMeal(recipes, 'snack'), proteinLeft, Math.max(kcalLeft, 220), used);
    if (snack) slots.push({ meal: 'snack', label: LABEL.snack, recipe: snack });
  }
  return { slots, status: slots.length > 0 ? 'plan' : 'empty' };
}

/** Najpierw porcje, które domykają zostające białko i mieszczą się w zostających kcal. */
export function rankForProteinGap(recipes: readonly Recipe[], gap: DayGap): Recipe[] {
  if (gap.remainingProtein <= 0) return [...recipes];
  const room = Math.max(gap.remainingKcal, 220);
  const score = (recipe: Recipe) => {
    const hit = Math.min(recipe.protein, gap.remainingProtein) / gap.remainingProtein;
    const fit = recipe.calories <= room * 1.15 ? 1 : Math.max(0, 1 - (recipe.calories - room) / room);
    return hit * 0.6 + fit * 0.4;
  };
  return [...recipes].sort((a, b) => score(b) - score(a) || b.protein - a.protein || a.title.localeCompare(b.title, 'pl'));
}

export function proteinNote(recipe: Recipe, gap: DayGap): string {
  if (gap.remainingKcal > 0 && recipe.calories > gap.remainingKcal + 120) return 'ponad zostające kcal';
  const left = Math.round(gap.remainingProtein - recipe.protein);
  if (left <= 0) return 'domyka białko';
  return `zostanie ${left} g`;
}
