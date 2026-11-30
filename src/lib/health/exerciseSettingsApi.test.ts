// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';

const upsert = vi.hoisted(() => vi.fn());
vi.mock('../supabase', () => ({ supabase: { from: () => ({ upsert }) } }));

import { mirrorOne, readExerciseSettings } from './exerciseSettings';
import { saveExerciseSettings } from './exerciseSettingsApi';

beforeEach(() => {
  localStorage.clear();
  upsert.mockReset().mockResolvedValue({ error: null });
});

describe('saveExerciseSettings', () => {
  it('links alternatives both ways and saves both rows', async () => {
    await saveExerciseSettings('u', { name: 'Martwy ciąg', restSeconds: 180, note: 'pas', alternatives: ['Martwy ciąg rumuński'], splitLoad: false, baseWeightKg: null });
    expect(readExerciseSettings('Martwy ciąg rumuński').alternatives).toEqual(['Martwy ciąg']);
    expect(upsert).toHaveBeenCalledTimes(2);
    expect(upsert.mock.calls[0][0]).toMatchObject({ exercise_key: 'martwy ciag', rest_seconds: 180, note: 'pas' });
  });

  it('removing an alternative unlinks it on the other side too', async () => {
    mirrorOne({ name: 'Martwy ciąg', restSeconds: null, note: '', alternatives: ['Martwy ciąg rumuński'], splitLoad: false, baseWeightKg: null });
    mirrorOne({ name: 'Martwy ciąg rumuński', restSeconds: 120, note: 'x', alternatives: ['Martwy ciąg'], splitLoad: false, baseWeightKg: null });
    await saveExerciseSettings('u', { name: 'Martwy ciąg', restSeconds: null, note: '', alternatives: [], splitLoad: false, baseWeightKg: null });
    const other = readExerciseSettings('Martwy ciąg rumuński');
    expect(other.alternatives).toEqual([]);
    expect(other.restSeconds).toBe(120);
  });

  it('keeps the change locally when the database is unreachable', async () => {
    upsert.mockResolvedValue({ error: { message: 'offline' } });
    await expect(saveExerciseSettings('u', { name: 'Dipy', restSeconds: 90, note: '', alternatives: [], splitLoad: false, baseWeightKg: null })).rejects.toBeTruthy();
    expect(readExerciseSettings('Dipy').restSeconds).toBe(90);
  });
});
