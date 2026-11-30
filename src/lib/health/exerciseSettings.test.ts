// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import {
  MAX_ALTERNATIVES,
  clampRest,
  configuredLoadKg,
  exerciseKey,
  formatRest,
  mirrorOne,
  readExerciseSettings,
  resolveRestSeconds,
  withAlternative,
  withoutAlternative,
} from './exerciseSettings';

beforeEach(() => localStorage.clear());

describe('exercise settings', () => {
  it('keys names without Polish diacritics or case differences', () => {
    expect(exerciseKey('  Martwy  Ciąg ')).toBe(exerciseKey('martwy ciag'));
  });

  it('own rest beats the global preference, which beats the per-type default', () => {
    expect(resolveRestSeconds('Martwy ciąg', 90, 120)).toBe(90);
    expect(resolveRestSeconds('Martwy ciąg', 0, 120)).toBe(120);
    mirrorOne({ name: 'Martwy ciąg', restSeconds: 180, note: '', alternatives: [], splitLoad: false, baseWeightKg: null });
    expect(resolveRestSeconds('martwy ciag', 90, 120)).toBe(180);
  });

  it('returns empty settings for an unknown exercise', () => {
    expect(readExerciseSettings('Wznosy bokiem')).toEqual({ name: 'Wznosy bokiem', restSeconds: null, note: '', alternatives: [], splitLoad: false, baseWeightKg: null });
  });

  it('clamps rest to 15 s steps within 15 s to 15 min', () => {
    expect(clampRest(5)).toBe(15);
    expect(clampRest(97)).toBe(90);
    expect(clampRest(5000)).toBe(900);
    expect(formatRest(150)).toBe('2:30');
  });

  it('adds alternatives without duplicates, self-links or going over the limit', () => {
    let list = withAlternative([], 'Martwy ciąg', 'Martwy ciąg rumuński');
    list = withAlternative(list, 'Martwy ciąg', 'martwy ciag rumunski');
    list = withAlternative(list, 'Martwy ciąg', 'Martwy ciąg');
    expect(list).toEqual(['Martwy ciąg rumuński']);
    for (let i = 0; i < 20; i += 1) list = withAlternative(list, 'Martwy ciąg', `Ćwiczenie ${i}`);
    expect(list).toHaveLength(MAX_ALTERNATIVES);
    expect(withoutAlternative(list, 'MARTWY CIĄG RUMUŃSKI')).not.toContain('Martwy ciąg rumuński');
  });

  it('counts one-side and base weight only when configured', () => {
    expect(configuredLoadKg('Wyciskanie hantli na ławce', 30)).toBe(30);
    mirrorOne({ name: 'Wyciskanie hantli na ławce', restSeconds: null, note: '', alternatives: [], splitLoad: true, baseWeightKg: null });
    expect(configuredLoadKg('Wyciskanie hantli na ławce', 30)).toBe(60);
    mirrorOne({ name: 'Hack squat', restSeconds: null, note: '', alternatives: [], splitLoad: true, baseWeightKg: 35 });
    expect(configuredLoadKg('Hack squat', 20)).toBe(75);
    expect(configuredLoadKg('Hack squat', 0)).toBe(35);
  });

  it('fills load fields for mirror entries saved before they existed', () => {
    localStorage.setItem('sparky_exercise_settings_v1', JSON.stringify({ dipy: { name: 'Dipy', restSeconds: 90, note: '', alternatives: [] } }));
    expect(readExerciseSettings('Dipy')).toMatchObject({ restSeconds: 90, splitLoad: false, baseWeightKg: null });
  });
});
