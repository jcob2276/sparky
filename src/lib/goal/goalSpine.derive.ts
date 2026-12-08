import { getTodayWarsaw, shiftDateStr } from '../date';
import { getWeekStartWarsaw, shiftWeekStart } from '../growth/growth';
import type { WeekDirectionGoals } from '../growth/growthWeek';
import type {
  WeekReviewRow,
  ResolvedWeekGoals,
  SprintContext,
  GoalSpine,
  StrategicGaps,
} from './goalSpine.types';

export function formatSprintWeekBridge(
  sprintGoal: string | null | undefined,
  weekStep: string | null | undefined,
): string | null {
  const goal = sprintGoal?.trim();
  if (!goal) return null;
  const step = weekStep?.trim() || '—';
  return `Sprint: ${goal} — ten tydzień jeden krok: ${step}`;
}

export function weekGoalsFromReview(row: WeekReviewRow | null | undefined): WeekDirectionGoals {
  return {
    intention: row?.week_intention ?? null,
    commitment: row?.week_commitment ?? null,
    cialo: row?.week_goal_cialo ?? null,
    duch: row?.week_goal_duch ?? null,
    konto: row?.week_goal_konto ?? null,
  };
}

export function weekGoalsAreEmpty(goals: WeekDirectionGoals): boolean {
  return !(
    goals.intention?.trim() ||
    goals.commitment?.trim() ||
    goals.cialo?.trim() ||
    goals.duch?.trim() ||
    goals.konto?.trim()
  );
}

/**
 * Klucze `weekly_reviews.week_start` dla tygodnia od poniedziałku. Przegląd (reviewCycle) od listopada 2026
 * zapisuje tygodnie od niedzieli, starsze wiersze mają poniedziałek: niedziela poprzedzająca jest pierwsza.
 */
export function weekReviewKeys(mondayWeekStart: string): [string, string] {
  return [shiftDateStr(mondayWeekStart, -1), mondayWeekStart];
}

/** Wiersz tygodnia z celami według kolejności kluczy; bez celów pierwszy istniejący. */
export function pickWeekReviewRow<T extends WeekReviewRow>(rows: readonly T[], keys: readonly string[]): T | null {
  const ordered = keys.map((key) => rows.find((row) => row.week_start === key)).filter((row): row is T => !!row);
  return ordered.find((row) => !weekGoalsAreEmpty(weekGoalsFromReview(row))) ?? ordered[0] ?? null;
}

export function resolveWeekGoals(
  weekStart: string,
  currentRow: WeekReviewRow | null | undefined,
  fallbackRow: WeekReviewRow | null | undefined,
): ResolvedWeekGoals {
  const fromCurrent = weekGoalsFromReview(currentRow);
  if (!weekGoalsAreEmpty(fromCurrent)) {
    return {
      ...fromCurrent,
      weekStart,
      source: 'week',
      fallbackWeekStart: null,
    };
  }
  if (fallbackRow) {
    return {
      ...weekGoalsFromReview(fallbackRow),
      weekStart,
      source: 'fallback',
      fallbackWeekStart: fallbackRow.week_start ?? null,
    };
  }
  return {
    ...fromCurrent,
    weekStart,
    source: 'empty',
    fallbackWeekStart: null,
  };
}

export function currentWeekStart(): string {
  return getWeekStartWarsaw(getTodayWarsaw());
}

export function previousWeekStart(fromWeekStart?: string): string {
  const base = fromWeekStart ?? currentWeekStart();
  return shiftWeekStart(base, -1);
}

export function isSprintClosingWeek(sprint: Pick<SprintContext, 'weekInSprint'>): boolean {
  return sprint.weekInSprint === 12;
}

export function strategicGapsFromSpine(
  spine: GoalSpine,
  openDreams: { id: string; title: string }[] = [],
  activeProjectDreamIds: Set<string> = new Set(),
): StrategicGaps {
  const projectRows = spine.longTerm.projects.filter((p) => p.projectId);
  const projectsWithoutKpi = projectRows
    .filter((p) => !p.kpis?.length)
    .map((p) => p.title);

  const pillars: Array<'cialo' | 'duch' | 'konto'> = ['cialo', 'duch', 'konto'];
  const pillarsWithDeclNoProject = pillars.filter((pillar) => {
    const decl = spine.longTerm.declarations?.[`goal_${pillar}`]?.trim();
    if (!decl) return false;
    return !projectRows.some((p) => p.id === pillar);
  });

  const dreamsWithoutActiveProject = openDreams
    .filter((d) => !activeProjectDreamIds.has(d.id))
    .map((d) => d.title);

  return {
    projects_without_kpi: projectsWithoutKpi,
    pillars_with_declaration_no_active_project: pillarsWithDeclNoProject,
    dreams_without_active_project: dreamsWithoutActiveProject,
  };
}
