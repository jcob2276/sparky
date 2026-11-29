import { describe, expect, it } from 'vitest';
import { EXERCISES, normalize } from '../../data/exercises';
import { stickMotionForExercise } from './exerciseStickMap';

describe('exerciseStickMap', () => {
  it('maps core lifts to stick motions', () => {
    expect(stickMotionForExercise('Martwy ciąg')).toBe('deadlift');
    expect(stickMotionForExercise('Przysiad ze sztangą')).toBe('squat');
    expect(stickMotionForExercise('Wyciskanie płaskie')).toBe('bench');
    expect(stickMotionForExercise('OHP sztangą')).toBe('ohp');
  });

  it('returns null for unknown / wellness entries', () => {
    expect(stickMotionForExercise('Sauna')).toBeNull();
    expect(stickMotionForExercise('')).toBeNull();
  });

  it('covers strength log exercises (core + accessories)', () => {
    const trainable = EXERCISES.filter((e) => !e.tags.includes('wellness') && !e.tags.includes('plyo'));
    const missing = trainable.filter((e) => stickMotionForExercise(e.name) == null).map((e) => normalize(e.name));
    // Celowo bez: russian twist, dead bug, pallof — słabo czytelne jako thumb.
    expect(missing.sort()).toEqual(['dead bug', 'pallof press', 'russian twist']);
  });
});

