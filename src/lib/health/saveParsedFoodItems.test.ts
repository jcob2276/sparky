import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ confirm: vi.fn(), capture: vi.fn() }));
vi.mock('./recentDuplicate', () => ({ confirmIfRecentDuplicate: mocks.confirm }));
vi.mock('./nutritionTrackerApi', () => ({ confirmMealCapture: mocks.capture }));

import { saveParsedFoodItems } from './foodLogging';

const item = { name: 'Napój proteinowy', grams: 350, calories: 214, protein: 35, carbs: 17, fat: 1, confidence: 'high' as const, source: 'database' as const };

beforeEach(() => {
  mocks.confirm.mockReset();
  mocks.capture.mockReset().mockResolvedValue(undefined);
});

describe('saveParsedFoodItems', () => {
  it('does not save a second copy when the user declines', async () => {
    mocks.confirm.mockResolvedValue(false);
    await expect(saveParsedFoodItems('u', [item], { date: '2026-11-30', mealType: 'dinner' })).resolves.toBe(false);
    expect(mocks.capture).not.toHaveBeenCalled();
  });

  it('saves normally when nothing similar was logged just now', async () => {
    mocks.confirm.mockResolvedValue(true);
    await expect(saveParsedFoodItems('u', [item], { date: '2026-11-30', mealType: 'dinner' })).resolves.toBe(true);
    expect(mocks.capture).toHaveBeenCalledTimes(1);
  });
});
