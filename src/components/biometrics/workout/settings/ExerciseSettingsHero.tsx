import ExerciseThumb from '../ExerciseThumb';
import { formatShortDateWarsaw } from '../../../../lib/date';
import type { ExerciseHistoryRow } from '../../../../lib/health/workout';

interface Props {
  name: string;
  best1RM: number | null;
  lastSession: ExerciseHistoryRow[] | null;
  lastSessionDate: string | null;
}

/** Najcięższa seria ostatniego treningu, np. „100 kg × 5”. */
function topSetLabel(rows: ExerciseHistoryRow[] | null): string | null {
  if (!rows?.length) return null;
  const top = [...rows].sort((a, b) => (b.weight ?? 0) - (a.weight ?? 0) || (b.reps ?? 0) - (a.reps ?? 0))[0];
  if (!top?.reps) return null;
  const kg = top.weight ? `${String(top.weight).replace('.', ',')} kg × ` : '';
  return `${kg}${top.reps}`;
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="border-b border-border-custom/50 py-1.5 last:border-b-0">
      <p className="text-2xs font-semibold text-text-muted">{label}</p>
      <p className="truncate text-lg font-bold leading-tight tabular-nums text-text-primary">{value}</p>
      {hint && <p className="truncate text-2xs text-text-muted">{hint}</p>}
    </div>
  );
}

/** Nagłówek okna: duża figurka i liczby z historii (bez wpisywania czegokolwiek). */
export default function ExerciseSettingsHero({ name, best1RM, lastSession, lastSessionDate }: Props) {
  const top = topSetLabel(lastSession);
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-border-custom bg-surface-2 p-4">
      <ExerciseThumb name={name} size="xl" />
      <div className="min-w-0 flex-1">
        <Stat
          label="1RM (szacunek)"
          value={best1RM ? `${Math.round(best1RM)} kg` : '—'}
          hint={best1RM ? 'najlepszy w historii' : 'brak serii z ciężarem'}
        />
        <Stat
          label="Ostatni trening"
          value={top ?? '—'}
          hint={lastSessionDate ? formatShortDateWarsaw(lastSessionDate) : undefined}
        />
      </div>
    </div>
  );
}
