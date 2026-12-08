import { beforeEach, describe, expect, it, vi } from 'vitest';

const workout = vi.fn();
const nutrition = vi.fn();
vi.mock('./health/workoutSideEffects', () => ({ scheduleWorkoutRefresh: workout }));
vi.mock('./health/nutritionSideEffects', () => ({ scheduleNutritionRefresh: nutrition }));

const { runReplayEffects } = await import('./offlineReplayEffects');

describe('runReplayEffects', () => {
  beforeEach(() => { workout.mockClear(); nutrition.mockClear(); });

  it('przelicza dzień treningu według startu w Warszawie', () => {
    runReplayEffects('u1', 'save_workout_atomic', { p_start_time: '2026-12-06T23:30:00.000Z' });
    expect(workout).toHaveBeenCalledWith('u1', ['2026-12-07']);
  });

  it('obsługuje trening z planu', () => {
    runReplayEffects('u1', 'save_planned_workout_atomic', { p_start_time: '2026-12-05T10:00:00.000Z' });
    expect(workout).toHaveBeenCalledWith('u1', ['2026-12-05']);
  });

  it('odświeża dzień posiłku', () => {
    runReplayEffects('u1', 'add_food_entry', { p_date: '2026-12-04' });
    expect(nutrition).toHaveBeenCalledWith('u1', '2026-12-04');
  });

  it('pomija inne zapisy', () => {
    runReplayEffects('u1', 'table:insert:habits', { payload: {} });
    expect(workout).not.toHaveBeenCalled();
    expect(nutrition).not.toHaveBeenCalled();
  });
});
