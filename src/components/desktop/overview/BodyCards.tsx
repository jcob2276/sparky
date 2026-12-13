import { MUSCLE_TAGS } from '../../../data/exercises';
import { getTodayWarsaw, formatShortDateWarsaw } from '../../../lib/date';
import type { BodyMetricRow, DesktopSessionRow } from '../../../lib/desktopDashboardTypes';
import { muscleSets } from '../../../lib/overview';
import { useVisionMeasurements } from '../../../lib/visionApi';
import { Columns, Figure, Meter, OverviewCard } from './OverviewCard';

export function WeightCard({ body }: { body: BodyMetricRow[] }) {
  const weights = body.filter((row) => row.weight != null && row.date).slice(-10);
  const low = Math.min(...weights.map((row) => row.weight as number)) - 1;
  const last = weights.at(-1)?.weight;
  const waist = body.filter((row) => row.waist != null).at(-1)?.waist;
  return (
    <OverviewCard title="Ciało" hint="ostatnie wpisy">
      {weights.length === 0 ? <p className="text-sm text-text-muted">Brak wpisów wagi.</p> : (
        <Columns items={weights.map((row) => ({ key: row.date as string, label: formatShortDateWarsaw(row.date as string), value: (row.weight as number) - low, text: String(row.weight), tone: 'bg-success' }))} />
      )}
      <div className="flex gap-6">
        <Figure value={last == null ? '—' : `${last} kg`} label="waga" />
        <Figure value={waist == null ? '—' : `${waist} cm`} label="talia" />
      </div>
    </OverviewCard>
  );
}

export function MusclesCard({ sessions }: { sessions: DesktopSessionRow[] }) {
  const muscles = muscleSets(sessions, getTodayWarsaw(), MUSCLE_TAGS);
  const max = muscles[0]?.sets || 1;
  const missing = muscles.filter((muscle) => muscle.sets === 0).map((muscle) => muscle.muscle);
  return (
    <OverviewCard title="Mięśnie" hint="serie efektywne, 7 dni">
      {missing.length > 0 && missing.length < muscles.length && (
        <p className="rounded-lg bg-warning/10 px-3 py-2 text-xs font-semibold text-warning">Następny trening: {missing.slice(0, 3).join(' · ')}</p>
      )}
      <ul className="space-y-1">
        {muscles.map((muscle) => <Meter key={muscle.muscle} label={muscle.muscle} value={muscle.sets} max={max} text={String(muscle.sets)} />)}
      </ul>
    </OverviewCard>
  );
}

export function EyesCard() {
  const { data = [] } = useVisionMeasurements();
  const latest = (eye: 'left' | 'right') => data.filter((m) => m.eye_measured === eye || m.eye_measured === 'both').at(-1);
  const show = (value?: number) => (value == null ? '—' : `${value.toFixed(2).replace('.', ',')} D`);
  return (
    <OverviewCard title="Wzrok" href="/optics">
      <Figure value={show(latest('left')?.diopters)} label="lewe oko" />
      <Figure value={show(latest('right')?.diopters)} label="prawe oko" />
    </OverviewCard>
  );
}
