import type { Recipe, RecipeFilters, RecipeQuickFilter } from './recipeTypes';
import { foldPl } from '@vanguard/domain';

const QUICK_RULES: Record<RecipeQuickFilter, (recipe: Recipe) => boolean> = {
  airfryer: (recipe) => recipe.is_airfryer_compatible,
  protein40: (recipe) => recipe.protein >= 40,
  protein50: (recipe) => recipe.protein >= 50,
  fast: (recipe) => recipe.prep_time + recipe.cook_time <= 15,
  lowCarb: (recipe) => recipe.carbs <= 15,
};


export function filterRecipes(recipes: readonly Recipe[], filters: RecipeFilters): Recipe[] {
  const query = foldPl(filters.query.trim());
  return recipes.filter((recipe) => {
    if (filters.onlyIds && !filters.onlyIds.has(recipe.id)) return false;
    if (filters.category && recipe.category !== filters.category) return false;
    for (const key of filters.quick) if (!QUICK_RULES[key](recipe)) return false;
    if (!query) return true;
    const haystack = foldPl([recipe.title, recipe.subcategory, ...recipe.tags, ...recipe.ingredients].join(' '));
    return haystack.includes(query);
  });
}
