import { describe, expect, it } from 'vitest';
import { pickWeekReviewRow, weekReviewKeys } from './goalSpine.derive';
import type { WeekReviewRow } from './goalSpine.types';

const row = (week_start: string, goal: string | null): WeekReviewRow => ({
  week_start, week_intention: null, week_commitment: null, week_goal_cialo: goal, week_goal_duch: null, week_goal_konto: null,
});

describe('week review keys', () => {
  it('looks up the Sunday-started review row before the legacy Monday one', () => {
    expect(weekReviewKeys('2026-12-07')).toEqual(['2026-12-06', '2026-12-07']);
  });

  it('finds goals saved by the Sunday review cycle for a Monday week', () => {
    const keys = weekReviewKeys('2026-12-07');
    expect(pickWeekReviewRow([row('2026-12-06', 'bieg')], keys)?.week_start).toBe('2026-12-06');
  });

  it('prefers a row with goals and falls back to any existing row', () => {
    const keys = weekReviewKeys('2026-11-23');
    expect(pickWeekReviewRow([row('2026-11-22', null), row('2026-11-23', 'siłownia')], keys)?.week_start).toBe('2026-11-23');
    expect(pickWeekReviewRow([row('2026-11-23', null)], keys)?.week_start).toBe('2026-11-23');
    expect(pickWeekReviewRow([], keys)).toBeNull();
  });
});
