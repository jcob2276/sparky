import { describe, expect, it } from 'vitest';
import { proposeEatingDay, proteinNote, rankForProteinGap } from './recipeDayPlan';
import type { Recipe } from './recipeTypes';

function dish(id: string, category: string, protein: number, calories: number): Recipe {
  return { id, title: id, category, protein, calories } as Recipe;
}

const book = [
  dish('owsianka', 'Śniadania', 35, 420),
  dish('slabe-sniadanie', 'Śniadania', 8, 250),
  dish('kurczak', 'Obiady', 48, 520),
  dish('zupa', 'Obiady', 12, 300),
  dish('ryba', 'Kolacje', 42, 480),
  dish('tost', 'Kolacje', 10, 280),
  dish('skyr', 'Przekąski & Snacki', 28, 180),
  dish('ciasto', 'Fit Słodkości & Desery', 6, 400),
];

describe('proposeEatingDay', () => {
  it('splits a full day into breakfast, lunch and dinner', () => {
    const plan = proposeEatingDay(book, { remainingKcal: 1800, remainingProtein: 160 }, 'breakfast');
    expect(plan.status).toBe('plan');
    expect(plan.slots.map((slot) => slot.recipe.id)).toEqual(['owsianka', 'kurczak', 'ryba', 'skyr']);
  });

  it('keeps lunch and dinner when the afternoon still has a partial gap', () => {
    const plan = proposeEatingDay(book, { remainingKcal: 900, remainingProtein: 70 }, 'lunch');
    expect(plan.slots.map((slot) => slot.meal)).toEqual(['lunch', 'dinner']);
  });

  it('offers one lean top-up when calories are gone but protein is not', () => {
    const plan = proposeEatingDay(book, { remainingKcal: 80, remainingProtein: 30 }, 'dinner');
    expect(plan.slots.map((slot) => slot.recipe.id)).toEqual(['skyr']);
    expect(plan.slots[0].label).toBe('Dopełnienie');
  });

  it('stays quiet once the day is already closed', () => {
    expect(proposeEatingDay(book, { remainingKcal: 40, remainingProtein: 2 }, 'dinner').status).toBe('closed');
  });
});

describe('rankForProteinGap', () => {
  it('puts a portion that fits the gap ahead of a heavier one', () => {
    const light = dish('light', 'Kolacje', 32, 380);
    const heavy = dish('heavy', 'Kolacje', 55, 1400);
    const ranked = rankForProteinGap([heavy, light], { remainingKcal: 500, remainingProtein: 40 });
    expect(ranked[0].id).toBe('light');
    expect(proteinNote(light, { remainingKcal: 500, remainingProtein: 40 })).toBe('zostanie 8 g');
    expect(proteinNote(heavy, { remainingKcal: 500, remainingProtein: 40 })).toBe('ponad zostające kcal');
  });
});
