import { describe, expect, it } from 'vitest';
import { shiftDateStr } from '../date';
import { evaluateLateMealExperiment } from './lateMealExperiment';

const dates = (from: string, n: number) => Array.from({ length: n }, (_, i) => shiftDateStr(from, i));

function scenario(treatmentHours: number, baselineHours: number[]) {
  const deep: Record<string, number> = {};
  const lastMeal: Record<string, number> = {};
  const baselineDays = dates('2026-11-01', 30);
  baselineDays.forEach((d, i) => { deep[d] = baselineHours[i % baselineHours.length]; });
  const expDays = dates('2026-12-01', 14);
  expDays.forEach((d) => {
    lastMeal[d] = 20 * 60;
    deep[shiftDateStr(d, 1)] = treatmentHours;
  });
  return { deep, lastMeal };
}

describe('evaluateLateMealExperiment', () => {
  it('counts adherence only on finished days with entries', () => {
    const { deep, lastMeal } = scenario(1.8, [1.4, 1.5]);
    lastMeal['2026-12-03'] = 22 * 60;
    delete lastMeal['2026-12-05'];
    const status = evaluateLateMealExperiment({ today: '2026-12-08', startDate: '2026-12-01', endDate: '2026-12-14', lastMealByDate: lastMeal, deepSleepByDate: deep });
    expect(status.dayNumber).toBe(8);
    expect(status.loggedDays).toBe(6);
    expect(status.adherentDays).toBe(5);
  });

  it('waits for enough nights before giving a verdict', () => {
    const { deep, lastMeal } = scenario(1.8, [1.4, 1.5]);
    const status = evaluateLateMealExperiment({ today: '2026-12-04', startDate: '2026-12-01', endDate: '2026-12-14', lastMealByDate: lastMeal, deepSleepByDate: deep });
    expect(status.beyondNoise).toBeNull();
  });

  it('calls a large improvement beyond noise', () => {
    const { deep, lastMeal } = scenario(2.2, [1.3, 1.4, 1.5, 1.35]);
    const status = evaluateLateMealExperiment({ today: '2026-12-12', startDate: '2026-12-01', endDate: '2026-12-14', lastMealByDate: lastMeal, deepSleepByDate: deep });
    expect(status.diffMin).toBeGreaterThan(40);
    expect(status.beyondNoise).toBe(true);
  });

  it('calls a small difference noise', () => {
    const { deep, lastMeal } = scenario(1.45, [1.2, 1.7, 1.4, 1.6, 1.3]);
    const status = evaluateLateMealExperiment({ today: '2026-12-12', startDate: '2026-12-01', endDate: '2026-12-14', lastMealByDate: lastMeal, deepSleepByDate: deep });
    expect(status.beyondNoise).toBe(false);
  });
});
