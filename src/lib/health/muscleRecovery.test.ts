import { describe, it, expect } from 'vitest';
import { halfLifeDecay, calculateSetTonnage, calculateMuscleFatigue, FATIGUE_HALF_LIFE_MS } from './muscleRecovery';

describe('muscleRecovery', () => {
  describe('halfLifeDecay', () => {
    it('returns 1.0 when age is 0', () => {
      expect(halfLifeDecay(0, 3600000)).toBe(1);
    });

    it('returns 0.5 at exactly one half-life', () => {
      expect(halfLifeDecay(3600000, 3600000)).toBeCloseTo(0.5);
    });

    it('returns 0.25 at two half-lives', () => {
      expect(halfLifeDecay(7200000, 3600000)).toBeCloseTo(0.25);
    });
  });

  describe('calculateSetTonnage', () => {
    it('calculates unweighted raw tonnage when 1RM is missing', () => {
      expect(calculateSetTonnage(100, 5)).toBe(500);
    });

    it('scales tonnage down when load is below 1RM using (load/1RM)^1.5', () => {
      // 100kg * 5 reps = 500. 1RM = 100kg -> intensity = 1.0 -> 500
      expect(calculateSetTonnage(100, 5, 100)).toBe(500);

      // Load = 50kg, 1RM = 100kg -> intensity = 0.5 -> (0.5)^1.5 ≈ 0.35355 -> 50 * 10 * 0.35355 = 176.8
      const tonnage50 = calculateSetTonnage(50, 10, 100);
      expect(tonnage50).toBeCloseTo(176.8, 0);
    });

    it('adds drop sets tonnage', () => {
      const mainPlusDrops = calculateSetTonnage(100, 5, null, [
        { weightKg: 80, reps: 5 },
        { weightKg: 60, reps: 5 },
      ]);
      // 100*5 + 80*5 + 60*5 = 500 + 400 + 300 = 1200
      expect(mainPlusDrops).toBe(1200);
    });
  });

  describe('calculateMuscleFatigue', () => {
    const baseTime = 1700000000000;

    it('returns 0 for all muscles when no sessions exist', () => {
      const fatigue = calculateMuscleFatigue([], baseTime);
      expect(fatigue['klatka']).toBe(0);
      expect(fatigue['plecy']).toBe(0);
    });

    it('calculates high fatigue immediately after a heavy chest session', () => {
      const sessions = [
        {
          date: baseTime,
          exercises: [
            {
              name: 'Bench Press',
              muscleTags: ['klatka', 'triceps'],
              sets: [
                { weightKg: 100, reps: 5 },
                { weightKg: 100, reps: 5 },
                { weightKg: 100, reps: 5 },
              ],
            },
          ],
        },
      ];

      const immediate = calculateMuscleFatigue(sessions, baseTime);
      expect(immediate['klatka']).toBeGreaterThan(0.2);
      expect(immediate['triceps']).toBeGreaterThan(0.2);
      expect(immediate['pośladki']).toBe(0);

      // After 36 hours (one half-life), fatigue should decay significantly
      const later = calculateMuscleFatigue(sessions, baseTime + FATIGUE_HALF_LIFE_MS);
      expect(later['klatka']).toBeLessThan(immediate['klatka']);
    });
  });
});
