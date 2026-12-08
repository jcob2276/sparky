import { describe, expect, it } from 'vitest';
import { computeExerciseSuggestion, computeRepsSuggestion } from './exerciseSuggestion';
import type { ExerciseHistoryRow } from './workout';

function row(
  setNumber: number,
  weight: number,
  reps: number,
  rir?: number,
): ExerciseHistoryRow {
  return {
    set_number: setNumber,
    weight,
    reps,
    rir: rir ?? null,
    session_id: 's1',
    muscle_tags: ['triceps'],
    exercise_name: 'Dipy',
  };
}

describe('computeRepsSuggestion', () => {
  it('dipy czyste BW → sugestia powtórzeń', () => {
    expect(computeExerciseSuggestion([row(1, 0, 10, 2), row(2, 0, 10, 2)], 'Dipy')?.mode).toBe('reps');
  });

  it('sugeruje +1 powt. przy dobrym RIR', () => {
    const s = computeRepsSuggestion([
      row(1, 0, 10, 2),
      row(2, 0, 10, 2),
    ]);
    expect(s?.action).toBe('progress');
    expect(s?.suggestedReps).toBe(11);
  });
});

describe('computeExerciseSuggestion', () => {
  it('dipy z beltem → sugestia kg', () => {
    const s = computeExerciseSuggestion(
      [
        row(1, 0, 10),
        row(2, 7.5, 8, 2),
        row(3, 7.5, 9, 2),
      ],
      'Dipy',
      ['triceps'],
    );
    expect(s?.mode).toBe('belt');
    if (s?.mode === 'belt') expect(s.weight.suggestedWeight).toBe(10);
  });
});
