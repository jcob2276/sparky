import { describe, expect, it } from 'vitest';
import { benchBest, paceText, runStatus } from './trainingGoals';

const session = (exercise_name: string, weight: number) => ({ id: exercise_name, date: '2026-12-01', workout_day: 'A', session_rpe: null,
  exercise_logs: [{ exercise_name, weight, reps: 8, muscle_tags: [], is_pws_or_msp: null, rir: null, rpe: null }] });

describe('trainingGoals', () => {
  it('takes the latest run and compares it with the target pace', () => {
    const run = (start_date: string, distance: number) => ({ sport_type: 'Run', distance, moving_time: 1800, start_date, best_efforts: null });
    const status = runStatus([run('2026-10-27T10:00:00Z', 9000), run('2026-10-29T10:00:00Z', 6000)], '2026-12-13');
    expect(status).toMatchObject({ date: '2026-10-29', daysAgo: 45, km: 6, pace: 300, targetPace: 270 });
    expect(paceText(270)).toBe('4:30');
  });

  it('keeps dumbbell presses apart from the barbell record', () => {
    expect(benchBest([session('Wyciskanie hantli na ławce', 17.5)])).toEqual({ barbell: null, dumbbell: 17.5 });
    expect(benchBest([session('Bench press', 60)])).toEqual({ barbell: 60, dumbbell: null });
  });
});
