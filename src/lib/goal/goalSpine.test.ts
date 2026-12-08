import { describe, expect, it } from 'vitest';
import {
  isSprintClosingWeek,
  resolveWeekGoals,
  weekGoalsAreEmpty,
  weekGoalsFromReview,
} from './goalSpine.queries';
import {
  rollupTaskCompletion,
} from './goalSpine.mutations';
import type {
  GoalKpiRow,
  GoalSpine,
} from './goalSpine.types';

function fakeKpi(id: string): GoalKpiRow {
  return { id } as GoalKpiRow;
}

describe('rollupTaskCompletion', () => {
  it('rolls up a plain numeric value when the project has exactly one KPI', () => {
    const result = rollupTaskCompletion('80', [fakeKpi('kpi-1')], 1);
    expect(result).toEqual({ kpiId: 'kpi-1', delta: 80 });
  });

  it('negates the delta when un-completing a task', () => {
    const result = rollupTaskCompletion('80', [fakeKpi('kpi-1')], -1);
    expect(result).toEqual({ kpiId: 'kpi-1', delta: -80 });
  });

  it('skips non-numeric target values', () => {
    expect(rollupTaskCompletion('30 min', [fakeKpi('kpi-1')], 1)).toBeNull();
    expect(rollupTaskCompletion('pół strony', [fakeKpi('kpi-1')], 1)).toBeNull();
  });

  it('skips when the project has no KPI', () => {
    expect(rollupTaskCompletion('80', [], 1)).toBeNull();
    expect(rollupTaskCompletion('80', undefined, 1)).toBeNull();
  });

  it('rolls up with preferred kpi when project has multiple', () => {
    expect(rollupTaskCompletion('80', [fakeKpi('kpi-1'), fakeKpi('kpi-2')], 1, 'kpi-2')).toEqual({
      kpiId: 'kpi-2',
      delta: 80,
    });
  });

  it('skips empty or zero values', () => {
    expect(rollupTaskCompletion('', [fakeKpi('kpi-1')], 1)).toBeNull();
    expect(rollupTaskCompletion('0', [fakeKpi('kpi-1')], 1)).toBeNull();
  });
});

describe('goalSpine week goals', () => {
  it('uses current week row when populated', () => {
    const result = resolveWeekGoals(
      '2026-06-23',
      {
        week_start: '2026-06-23',
        week_intention: 'Kontakt',
        week_commitment: null,
        week_goal_cialo: 'Siłka',
        week_goal_duch: null,
        week_goal_konto: null,
      },
      null,
    );
    expect(result.source).toBe('week');
    expect(result.cialo).toBe('Siłka');
    expect(result.fallbackWeekStart).toBeNull();
  });

  it('falls back only from immediate previous week', () => {
    const result = resolveWeekGoals(
      '2026-06-30',
      {
        week_start: '2026-06-30',
        week_intention: null,
        week_commitment: null,
        week_goal_cialo: null,
        week_goal_duch: null,
        week_goal_konto: null,
      },
      {
        week_start: '2026-06-23',
        week_intention: null,
        week_commitment: null,
        week_goal_cialo: 'Ten tydzień',
        week_goal_duch: null,
        week_goal_konto: null,
      },
    );
    expect(result.source).toBe('fallback');
    expect(result.cialo).toBe('Ten tydzień');
    expect(result.fallbackWeekStart).toBe('2026-06-23');
  });

  it('falls back when current week empty and fallback provided', () => {
    const result = resolveWeekGoals(
      '2026-06-23',
      {
        week_start: '2026-06-23',
        week_intention: null,
        week_commitment: null,
        week_goal_cialo: null,
        week_goal_duch: null,
        week_goal_konto: null,
      },
      {
        week_start: '2026-06-16',
        week_intention: null,
        week_commitment: null,
        week_goal_cialo: 'Poprzedni tydzień',
        week_goal_duch: null,
        week_goal_konto: null,
      },
    );
    expect(result.source).toBe('fallback');
    expect(result.cialo).toBe('Poprzedni tydzień');
    expect(result.fallbackWeekStart).toBe('2026-06-16');
  });

  it('empty when no rows', () => {
    const goals = weekGoalsFromReview(null);
    expect(weekGoalsAreEmpty(goals)).toBe(true);
    const result = resolveWeekGoals('2026-06-23', null, null);
    expect(result.source).toBe('empty');
  });

  it('detects sprint closing week', () => {
    expect(isSprintClosingWeek({ weekInSprint: 12 })).toBe(true);
    expect(isSprintClosingWeek({ weekInSprint: 11 })).toBe(false);
  });
});
