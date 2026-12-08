import { describe, expect, it } from 'vitest';
import { computeSafeToSpend } from '@vanguard/domain';

describe('finance domain v2', () => {
  it('computes safe to spend', () => {
    const r = computeSafeToSpend({
      liquid: 50000,
      monthlyIncome: 15000,
      monthlyExpenses: 6000,
      emergencyTargetMonths: 6,
      spentThisMonth: 2000,
      daysLeftInMonth: 10,
    });
    expect(r.safeToday).toBeGreaterThan(0);
    expect(r.breakdown.freeCashFlow).toBe(9000);
  });
});
