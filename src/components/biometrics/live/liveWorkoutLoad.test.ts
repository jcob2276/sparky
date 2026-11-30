// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import type { WorkoutExercise, WorkoutSet } from '../workout/workoutUtils';
import { mirrorOne } from '../../../lib/health/exerciseSettings';
import { isPersonalRecord, summarize } from './liveWorkoutUtils';

const set = (patch: Partial<WorkoutSet>): WorkoutSet => ({ id: Math.random(), kg: '', reps: '', rir: '', msp: false, ...patch });
const dbPress: WorkoutExercise = { id: 1, name: 'Wyciskanie hantli na ławce', tags: ['klatka'], sets: [set({ kg: '30', reps: '10', done: true })] };

beforeEach(() => localStorage.clear());

describe('load settings in the live workout', () => {
  it('counts per-side dumbbell weight twice in the session volume', () => {
    expect(summarize([dbPress]).volumeKg).toBe(300);
    mirrorOne({ name: dbPress.name, restSeconds: null, note: '', alternatives: [], splitLoad: true, baseWeightKg: null });
    expect(summarize([dbPress]).volumeKg).toBe(600);
  });

  it('compares a new set with the record using the same load rules', () => {
    mirrorOne({ name: dbPress.name, restSeconds: null, note: '', alternatives: [], splitLoad: true, baseWeightKg: null });
    // 30 kg na stronę × 10 = 60 kg × 10 → e1RM 80; rekord 75 jest pobity, choć „surowe” 30 kg by go nie pobiło.
    expect(isPersonalRecord(set({ kg: '30', reps: '10' }), 75, dbPress.name)).toBe(true);
    expect(isPersonalRecord(set({ kg: '30', reps: '10' }), 75)).toBe(false);
  });
});
