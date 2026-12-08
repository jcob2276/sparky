import { describe, expect, it } from 'vitest';
import { rirAdjustedE1rm, rirEffectiveness, linearTrendSlope, sessionRpeRirMismatch } from '@vanguard/domain';

describe('setMetrics (domain)', () => {
  it('rirEffectiveness decays with higher RIR', () => {
    expect(rirEffectiveness(0)).toBe(1);
    expect(rirEffectiveness(4)).toBe(0.7);
    expect(rirEffectiveness(null)).toBe(1);
  });

  it('rirAdjustedE1rm adds RIR to reps', () => {
    const raw = rirAdjustedE1rm(100, 5, null);
    const adjusted = rirAdjustedE1rm(100, 5, 2);
    expect(adjusted).toBeGreaterThan(raw!);
  });
});

describe('sessionAnalytics (domain)', () => {

  it('linearTrendSlope detects rising series', () => {
    const t = linearTrendSlope([80, 82, 85, 88]);
    expect(t?.label).toBe('rising');
  });

  it('sessionRpeRirMismatch flags large delta', () => {
    const m = sessionRpeRirMismatch(5, [
      { reps: 8, rir: 0 },
      { reps: 8, rir: 0 },
    ]);
    expect(m?.flagged).toBe(true);
  });
});
