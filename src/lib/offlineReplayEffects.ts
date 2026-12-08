import { getTodayWarsaw, getWarsawDateString } from './date';
import { scheduleNutritionRefresh } from './health/nutritionSideEffects';
import { scheduleWorkoutRefresh } from './health/workoutSideEffects';

const WORKOUT_RPCS = new Set(['save_workout_atomic', 'save_planned_workout_atomic']);

/** Dzień sesji liczony jak w RPC: start w Warszawie, a bez startu dzień zapisu (czyli replayu). */
function workoutDate(startTime: unknown): string {
  const start = typeof startTime === 'string' ? new Date(startTime) : null;
  return start && !Number.isNaN(start.getTime()) ? getWarsawDateString(start) : getTodayWarsaw();
}

/** Te same skutki uboczne co przy zapisie online, uruchamiane po udanym odtworzeniu z kolejki. */
export function runReplayEffects(ownerId: string, fn: string, args: Record<string, unknown>): void {
  if (WORKOUT_RPCS.has(fn)) {
    scheduleWorkoutRefresh(ownerId, [workoutDate(args.p_start_time)]);
  } else if (fn === 'add_food_entry' && typeof args.p_date === 'string') {
    scheduleNutritionRefresh(ownerId, args.p_date);
  }
}
