import type { RecipeQuickFilter } from './recipeTypes';
import type { RecipeSort } from './sortRecipes';

export const QUICK_LABEL: Record<RecipeQuickFilter, string> = {
  airfryer: 'Air fryer',
  protein40: '40 g+ białka',
  protein50: '50 g+ białka',
  fast: 'Do 15 min',
  lowCarb: 'Low-carb',
};

const QUICK_KEYS = Object.keys(QUICK_LABEL) as RecipeQuickFilter[];

export function isQuickFilter(id: string): id is RecipeQuickFilter {
  return (QUICK_KEYS as readonly string[]).includes(id);
}

export type ProteinLevel = 'any' | 'protein40' | 'protein50';

export const PROTEIN_OPTIONS: { id: ProteinLevel; label: string }[] = [
  { id: 'any', label: 'Dowolnie' },
  { id: 'protein40', label: '40 g+' },
  { id: 'protein50', label: '50 g+' },
];

export const SORT_OPTIONS: { id: RecipeSort; label: string }[] = [
  { id: 'book', label: 'Kolejność książki' },
  { id: 'protein', label: 'Najwięcej białka' },
  { id: 'time', label: 'Najszybsze' },
  { id: 'calories', label: 'Najmniej kcal' },
];

export function proteinLevel(quick: ReadonlySet<RecipeQuickFilter>): ProteinLevel {
  if (quick.has('protein50')) return 'protein50';
  if (quick.has('protein40')) return 'protein40';
  return 'any';
}

export function sortLabel(sort: RecipeSort): string {
  return SORT_OPTIONS.find((option) => option.id === sort)?.label ?? SORT_OPTIONS[0].label;
}
