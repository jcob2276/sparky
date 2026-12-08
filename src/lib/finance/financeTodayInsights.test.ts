import { describe, expect, it } from 'vitest';
import { buildBudgetProgress } from './financeTodayInsights';

describe('financeTodayInsights', () => {

  it('builds budget progress with over budget flag', () => {
    const progress = buildBudgetProgress({ effectiveExpenses: 1000, spentThisMonth: 1200 });
    expect(progress?.overBudget).toBe(true);
    expect(progress?.remaining).toBe(0);
  });
});
