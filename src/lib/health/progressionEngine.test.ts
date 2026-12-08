/* eslint-disable max-lines-per-function */
import { describe, it, expect } from 'vitest';
import { selectEpleyDeloadCandidate, countConsecutiveStalls, type PastSessionResult } from './progressionEngine';

describe('progressionEngine', () => {
  describe('selectEpleyDeloadCandidate', () => {
    it('finds plate grid candidate hitting ~90% 1RM', () => {
      // 100kg x 5 reps -> e1RM = 100 * (1 + 5/30) = 116.67 kg
      // Target deload 1RM = 116.67 * 0.9 = 105 kg
      // Ideal weight for 5 reps: 105 / (1 + 5/30) = 90 kg
      const candidate = selectEpleyDeloadCandidate(100, 5, 2.5, 0.9);
      expect(candidate).not.toBeNull();
      expect(candidate?.weight).toBe(90);
      expect(candidate?.reps).toBe(5);
    });
  });

  describe('countConsecutiveStalls', () => {
    it('counts failures from the end', () => {
      const history: PastSessionResult[] = [
        { weight: 100, reps: [5, 5], targetReps: 5, targetWeight: 100, ok: true },
        { weight: 102.5, reps: [5, 4], targetReps: 5, targetWeight: 102.5, ok: false },
        { weight: 102.5, reps: [4, 4], targetReps: 5, targetWeight: 102.5, ok: false },
      ];
      expect(countConsecutiveStalls(history)).toBe(2);
    });
  });
});
