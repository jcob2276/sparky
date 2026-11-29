import { describe, expect, it } from 'vitest';
import recipesJson from '../../data/recipes.json';
import { filterRecipes } from './filterRecipes';
import { sortRecipes } from './sortRecipes';
import { estimatePortionGrams, recipeMealType, recipeToMealItem } from './recipeToMealItem';
import type { Recipe } from './recipeTypes';

const recipes = recipesJson as Recipe[];
const none = new Set<never>();

describe('recipe book data', () => {
  it('has unique ids and plausible macros', () => {
    expect(new Set(recipes.map((recipe) => recipe.id)).size).toBe(recipes.length);
    for (const recipe of recipes) {
      const fromMacros = 4 * recipe.protein + 4 * recipe.carbs + 9 * recipe.fat;
      expect(Math.abs(recipe.calories - fromMacros), recipe.id).toBeLessThanOrEqual(80);
      expect(recipe.ingredients.length, recipe.id).toBeGreaterThan(0);
      expect(recipe.instructions.length, recipe.id).toBeGreaterThan(0);
    }
  });
});

describe('recipe photos', () => {
  it('uses https image urls only', () => {
    const withImage = recipes.filter((recipe) => recipe.image !== undefined);
    expect(withImage.length).toBeGreaterThan(0);
    for (const recipe of withImage) expect(recipe.image, recipe.id).toMatch(/^https:\/\//);
  });
});

describe('filterRecipes', () => {
  it('applies quick filters together', () => {
    const result = filterRecipes(recipes, { query: '', category: null, quick: new Set(['airfryer', 'protein50']) });
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((recipe) => recipe.is_airfryer_compatible && recipe.protein >= 50)).toBe(true);
  });

  it('searches without regard to Polish diacritics', () => {
    const result = filterRecipes(recipes, { query: 'poledwiczki', category: null, quick: none });
    expect(result.some((recipe) => /polędwiczk/i.test(recipe.title + recipe.ingredients.join(' ')))).toBe(true);
  });

  it('limits results to the given ids (favorites)', () => {
    const ids = new Set([recipes[0].id, recipes[3].id]);
    const result = filterRecipes(recipes, { query: '', category: null, quick: none, onlyIds: ids });
    expect(result.map((recipe) => recipe.id).sort()).toEqual([...ids].sort());
    expect(filterRecipes(recipes, { query: '', category: null, quick: none, onlyIds: new Set() })).toEqual([]);
  });

  it('keeps book order and ranks the rest', () => {
    const sample = recipes.slice(0, 4);
    expect(sortRecipes(sample, 'book').map((recipe) => recipe.id)).toEqual(sample.map((recipe) => recipe.id));
    const byProtein = sortRecipes(sample, 'protein').map((recipe) => recipe.protein);
    expect([...byProtein].sort((a, b) => b - a)).toEqual(byProtein);
    const byTime = sortRecipes(sample, 'time');
    const minutes = (recipe: Recipe) => recipe.prep_time + recipe.cook_time;
    expect(minutes(byTime[0])).toBeLessThanOrEqual(minutes(byTime[byTime.length - 1]));
  });

  it('filters by category', () => {
    const result = filterRecipes(recipes, { query: '', category: 'Śniadania', quick: none });
    expect(result.every((recipe) => recipe.category === 'Śniadania')).toBe(true);
  });
});

describe('recipeToMealItem', () => {
  it('sums gram quantities and falls back when there are none', () => {
    expect(estimatePortionGrams({ ingredients: ['200g kurczaka', '80 g serka', 'sól'] })).toBe(280);
    expect(estimatePortionGrams({ ingredients: ['sól', 'pieprz'] })).toBe(300);
  });

  it('marks the macros as an estimate for one portion', () => {
    const item = recipeToMealItem(recipes[0]);
    expect(item.calories).toBe(recipes[0].calories);
    expect(item.parseMeta?.macroSource).toBe('llm_estimate');
    expect(item.grams).toBeGreaterThan(0);
  });

  it('maps categories to meal types', () => {
    expect(recipeMealType({ category: 'Śniadania' })).toBe('breakfast');
    expect(recipeMealType({ category: 'Fit Słodkości & Desery' })).toBe('snack');
    expect(recipeMealType({ category: 'Lunche & Do Pracy' })).toBe('lunch');
  });
});
