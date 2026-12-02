import { describe, expect, it } from 'vitest';
import { analyzeLateMealSleep, type MealDay } from './lateMealSleep';

function build(lateDeep: number[], earlyDeep: number[]) {
  const days: MealDay[] = [];
  const deep: Record<string, number> = {};
  let n = 1;
  const add = (hours: number, minute: number) => {
    const date = `2026-10-${String(n).padStart(2, '0')}`;
    const next = `2026-10-${String(n + 1).padStart(2, '0')}`;
    days.push({ date, lastMealMinute: minute });
    deep[next] = hours;
    n += 2;
  };
  lateDeep.forEach((h) => add(h, 22 * 60));
  earlyDeep.forEach((h) => add(h, 19 * 60));
  return { days, deep };
}

describe('analyzeLateMealSleep', () => {
  it('needs at least five nights in each group', () => {
    const { days, deep } = build([1, 1, 1, 1], [2, 2, 2, 2, 2, 2]);
    expect(analyzeLateMealSleep(days, deep)).toBeNull();
  });

  it('reports a difference that is beyond the usual night-to-night spread', () => {
    const { days, deep } = build([1.0, 1.1, 0.9, 1.0, 1.05, 0.95], [1.8, 1.9, 1.85, 1.75, 1.95, 1.8]);
    const result = analyzeLateMealSleep(days, deep)!;
    expect(result.diffMin).toBeGreaterThan(40);
    expect(result.beyondNoise).toBe(true);
    expect(result.lateNights).toBe(6);
  });

  it('calls a small difference noise', () => {
    const { days, deep } = build([1.4, 1.9, 1.2, 1.7, 1.5], [1.5, 1.8, 1.3, 1.6, 1.6]);
    const result = analyzeLateMealSleep(days, deep)!;
    expect(result.beyondNoise).toBe(false);
  });

  it('ignores days without a matching night', () => {
    const { days, deep } = build([1, 1, 1, 1, 1], [2, 2, 2, 2, 2]);
    expect(analyzeLateMealSleep([...days, { date: '2026-12-30', lastMealMinute: 1300 }], deep)?.lateNights).toBe(5);
  });
});
