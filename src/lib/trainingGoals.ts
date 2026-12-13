/** Cele siłowe i biegowe z celu „Ciało”: 10 km poniżej 45 min do marca 2027 i 100 kg na klatę. */
import { daysBetweenDateStr } from './date';
import type { DesktopSessionRow, StravaActivityRow } from './desktopDashboardTypes';

const RUN_GOAL = { km: 10, seconds: 45 * 60, until: '2027-03-31' };
export const BENCH_GOAL_KG = 100;

const isRun = (sport: string) => sport.toLowerCase().includes('run');

export function paceText(secondsPerKm: number) {
  const total = Math.round(secondsPerKm);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export function runStatus(strava: StravaActivityRow[], today: string) {
  const runs = strava
    .filter((a) => isRun(a.sport_type) && (a.distance ?? 0) >= 1000 && (a.moving_time ?? 0) > 0)
    .sort((a, b) => b.start_date.localeCompare(a.start_date));
  const last = runs[0];
  if (!last) return null;
  const date = last.start_date.slice(0, 10);
  return {
    date,
    daysAgo: daysBetweenDateStr(date, today),
    km: (last.distance as number) / 1000,
    pace: (last.moving_time as number) / ((last.distance as number) / 1000),
    targetPace: RUN_GOAL.seconds / RUN_GOAL.km,
    daysLeft: daysBetweenDateStr(today, RUN_GOAL.until),
  };
}

/** Największy ciężar w wyciskaniu na ławce; sztanga liczy się do celu, hantle tylko informacyjnie. */
export function benchBest(sessions: DesktopSessionRow[]) {
  const logs = sessions.flatMap((s) => s.exercise_logs).filter((log) => /bench|na ławce|wyciskanie.*(sztang|klatk)/i.test(log.exercise_name));
  const best = (dumbbell: boolean) => Math.max(0, ...logs.filter((log) => /hantl|dumbbell/i.test(log.exercise_name) === dumbbell).map((log) => log.weight ?? 0));
  return { barbell: best(false) || null, dumbbell: best(true) || null };
}
