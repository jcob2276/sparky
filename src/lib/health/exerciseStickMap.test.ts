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
    // Celowo bez figurki: ćwiczenia, których żaden wzorzec ruchu nie oddaje (zostaje zdjęcie lub ikona).
    // Zła figurka (np. wznosy bokiem dla rozpiętek) myli bardziej niż jej brak.
    expect(missing.sort()).toEqual([
      'ab wheel rollout', 'cable crunch', 'dead bug', 'leg curl', 'leg raise na drazku', 'odwrotne rozpietki',
      'overh. triceps ext. (linka)', 'pallof press', 'plank', 'prostowanie lokci (wyciag)', 'pushdown na lince',
      'rozpietki', 'russian twist', 'stanie na rekach', 'wspiecia na lydki',
    ]);
  });
});

