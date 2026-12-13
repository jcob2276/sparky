import { formatShortDateWarsaw, getTodayWarsaw } from '../../../lib/date';
import type { DesktopSessionRow, StravaActivityRow } from '../../../lib/desktopDashboardTypes';
import { BENCH_GOAL_KG, benchBest, paceText, runStatus } from '../../../lib/trainingGoals';
import { Figure, Meter, OverviewCard } from './OverviewCard';

export function TrainingGoalCards({ strava, sessions }: { strava: StravaActivityRow[]; sessions: DesktopSessionRow[] }) {
  const run = runStatus(strava, getTodayWarsaw());
  const bench = benchBest(sessions);
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <OverviewCard title="10 km poniżej 45 min" hint={run ? `zostało ${run.daysLeft} dni` : 'do marca 2027'}>
        {!run ? <p className="text-sm text-text-muted">Brak biegów w ostatnich tygodniach.</p> : (
          <>
            <div className="flex gap-8">
              <Figure value={paceText(run.pace)} label="ostatnie tempo /km" />
              <Figure value={paceText(run.targetPace)} label="potrzebne /km" tone="text-success" />
            </div>
            <p className={`rounded-lg px-3 py-2 text-xs font-semibold ${run.daysAgo > 14 ? 'bg-warning/10 text-warning' : 'bg-surface-2 text-text-muted'}`}>
              Ostatni bieg {formatShortDateWarsaw(run.date)}: {run.km.toFixed(1).replace('.', ',')} km, {run.daysAgo} dni temu.
            </p>
          </>
        )}
      </OverviewCard>
      <OverviewCard title="100 kg na klatę" hint="wyciskanie sztangi">
        <Figure value={bench.barbell ? `${bench.barbell} kg` : '—'} label="najlepsza seria" />
        {bench.barbell ? <ul><Meter label="cel" value={bench.barbell} max={BENCH_GOAL_KG} text={`${BENCH_GOAL_KG} kg`} /></ul> : (
          <p className="rounded-lg bg-surface-2 px-3 py-2 text-xs text-text-muted">
            Brak zapisanych serii ze sztangą{bench.dumbbell ? ` (hantle: do ${bench.dumbbell} kg)` : ''}. Wpisz je na następnym treningu.
          </p>
        )}
      </OverviewCard>
    </div>
  );
}
