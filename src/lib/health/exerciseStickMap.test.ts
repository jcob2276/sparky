import { describe, expect, it } from 'vitest';
import { EXERCISES } from '../../data/exercises';
import { stickMotionForExercise } from './exerciseStickMap';
import { foldPl } from '@vanguard/domain';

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
    const missing = trainable.filter((e) => stickMotionForExercise(e.name) == null).map((e) => foldPl(e.name));
    expect(missing).toEqual([]);
  });

  it('maps English catalog names by keyword, specific before generic', () => {
    expect(stickMotionForExercise('Dumbbell Flyes')).toBe('fly');
    expect(stickMotionForExercise('Reverse Flyes')).toBe('reverseFly');
    expect(stickMotionForExercise('Lying Leg Curls')).toBe('legCurl');
    expect(stickMotionForExercise('Hammer Curls')).toBe('curl');
    expect(stickMotionForExercise('Romanian Deadlift')).toBe('deadlift');
    expect(stickMotionForExercise('Barbell Walking Lunge')).toBe('lunge');
    expect(stickMotionForExercise('Wide-Grip Lat Pulldown')).toBe('latPulldown');
    expect(stickMotionForExercise('Triceps Pushdown')).toBe('pushdown');
    expect(stickMotionForExercise('Standing Calf Raises')).toBe('calf');
  });

  it('leaves movements without a fitting figure alone', () => {
    expect(stickMotionForExercise('Upright Barbell Row')).toBeNull();
    expect(stickMotionForExercise('Barbell Shrug')).toBeNull();
    expect(stickMotionForExercise('Power Clean')).toBeNull();
    expect(stickMotionForExercise('Seated Dumbbell Palms-Up Wrist Curl')).toBeNull();
    expect(stickMotionForExercise('Standing Dumbbell Press')).toBe('ohp');
  });
});
