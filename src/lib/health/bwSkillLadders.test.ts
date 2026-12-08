import { describe, expect, it } from 'vitest';
import { isIsometricExercise } from './bwSkillLadders';

describe('isIsometricExercise', () => {
  it('flags plank and hang', () => {
    expect(isIsometricExercise('Plank')).toBe(true);
    expect(isIsometricExercise('Zwis pasywny')).toBe(true);
    expect(isIsometricExercise('Pompki')).toBe(false);
  });
});
