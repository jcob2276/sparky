import type { ExerciseHistoryRow } from './workout';

export function sortedHistorySets(rows: ExerciseHistoryRow[]): ExerciseHistoryRow[] {
  return [...rows].sort((a, b) => (a.set_number ?? 0) - (b.set_number ?? 0));
}
