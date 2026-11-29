import type { Recipe } from './recipeTypes';

export type RecipeSort = 'book' | 'protein' | 'time' | 'calories';

function rank(recipe: Recipe, sort: Exclude<RecipeSort, 'book'>): number {
  if (sort === 'protein') return -recipe.protein;
  if (sort === 'time') return recipe.prep_time + recipe.cook_time;
  return recipe.calories;
}

/** Kolejność książki zostawia układ ze zdjęciami na górze. Reszta szereguje cały wynik. */
export function sortRecipes(recipes: readonly Recipe[], sort: RecipeSort): Recipe[] {
  if (sort === 'book') return [...recipes];
  return [...recipes].sort((a, b) => rank(a, sort) - rank(b, sort) || a.title.localeCompare(b.title, 'pl'));
}
