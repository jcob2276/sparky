import type { EnrichedCheckpoint } from './checkpoints';
import type { PowerListWeekStats, WeekDirectionGoals } from './growth/growthWeek';

export type DirectionUrgentTodo = {
  id: string;
  title: string;
  priority: string;
  due_date: string | null;
  projectId: string | null;
  projectName: string | null;
};

export type DirectionProjectSummary = {
  id: string;
  name: string;
  goal: string | null;
  primarySkillId: string | null;
  kpis: { id: string; name: string; current: number | null; target: number | null }[];
};

export type DirectionContextData = {
  weekStart: string;
  weekGoals: WeekDirectionGoals;
  /** Canonical week-goal resolution (goalSpine); optional for legacy test fixtures */
  weekGoalsMeta?: {
    source: 'week' | 'fallback' | 'empty';
    fallbackWeekStart: string | null;
  };
  checkpoints: {
    all: EnrichedCheckpoint[];
    overdue: EnrichedCheckpoint[];
    upcoming: EnrichedCheckpoint[];
  };
  urgentTodos: DirectionUrgentTodo[];
  activeProjects: DirectionProjectSummary[];
  powerListStats: PowerListWeekStats;
  sprintGoal: string | null;
  sprintLabel: string | null;
  sprintFocusProjectIds: string[];
  monthTheme: string | null;
  monthLabel: string | null;
  bhagLine: string | null;
  weekCheckpointsDone: number;
  weekCheckpointsDue: number;
  skills: { id: string; label: string; key: string }[];
  readinessScore?: number | null;
  recoveryScore?: number | null;
};

export * from './dailyPlanKpiHints'
