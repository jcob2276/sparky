import { type CallPhase } from '@vanguard/domain';

interface PhaseTrend {
  phase: CallPhase;
  label: string;
  /** Rozmowy sprzedażowe, w których etap został oceniony. */
  calls: number;
  /** Średnia z ostatnich rozmów (okno WINDOW) albo null przy za małej próbie. */
  recent: number | null;
  /** Zmiana względem poprzedniego okna albo null, gdy poprzednie okno jest za małe. */
  delta: number | null;
}

interface CriterionStat {
  id: string;
  label: string;
  phaseLabel: string;
  calls: number;
}

export interface PhaseReport {
  salesCalls: number;
  trends: PhaseTrend[];
  /** Najniżej oceniany etap i jego najczęściej brakujące kryterium. */
  fix: { trend: PhaseTrend; missed: CriterionStat | null } | null;
  /** Kryteria brakujące w co najmniej MIN_REPEAT rozmowach. */
  repeating: CriterionStat[];
  /** Kryteria spełniane prawie zawsze (do zachowania). */
  working: CriterionStat[];
}

const MIN_REPEAT = 3;
