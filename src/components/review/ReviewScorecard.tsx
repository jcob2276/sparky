import type { ReviewWeekSnapshot } from '../../lib/goal/reviewCycle.data';

interface RowDef {
  label: string;
  cur: number | null;
  prev: number | null;
  format: (v: number) => string;
  deltaFormat?: (diff: number) => string;
  higherIsBetter: boolean;
}

const fmtHours = (v: number) => `${v.toFixed(1).replace('.', ',')} h`;
const fmtMinHours = (m: number) => `${(m / 60).toFixed(1).replace('.', ',')} h`;
const fmtMin = (m: number) => `${Math.round(m)} min`;
const fmtInt = (v: number) => v.toLocaleString('pl-PL');
const fmtPln = (v: number) => `${Math.round(v).toLocaleString('pl-PL')} zł`;

function DeltaCell({ row }: { row: RowDef }) {
  if (row.cur == null || row.prev == null) return <span className="text-text-muted">—</span>;
  const diff = Math.round((row.cur - row.prev) * 10) / 10;
  if (diff === 0) return <span className="text-text-muted">0</span>;
  const good = row.higherIsBetter ? diff > 0 : diff < 0;
  const arrow = diff > 0 ? '↗' : '↘';
  const sign = diff > 0 ? '+' : '';
  const text = row.deltaFormat ? row.deltaFormat(diff) : `${sign}${diff}`;
  return <span className={`font-semibold tabular-nums ${good ? 'text-success' : 'text-danger'}`}>{arrow} {text}</span>;
}

function GroupTable({ title, rows }: { title: string; rows: RowDef[] }) {
  const visible = rows.filter((r) => r.cur != null || r.prev != null);
  if (!visible.length) return null;
  return (
    <div className="space-y-1">
      <span className="block text-2xs font-bold text-text-muted">{title}</span>
      <div className="divide-y divide-border-custom/30 rounded-lg bg-surface-2/35">
        {visible.map((row) => (
          <div key={row.label} className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-3 px-2.5 py-1.5 text-2xs">
            <span className="truncate font-medium text-text-primary">{row.label}</span>
            <span className="font-bold tabular-nums text-text-primary">{row.cur != null ? row.format(row.cur) : '—'}</span>
            <span className="tabular-nums text-text-muted">{row.prev != null ? row.format(row.prev) : '—'}</span>
            <span className="w-16 text-right"><DeltaCell row={row} /></span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Scorecard porównujący ten tydzień z zeszłym tygodniem dla wszystkich kluczowych metryk z bazy. */
export default function ReviewScorecard({
  current,
  previous,
  period = 'week',
}: {
  current: ReviewWeekSnapshot;
  previous: ReviewWeekSnapshot;
  /** Miesiąc porównuje 28 dni z poprzednimi 28. */
  period?: 'week' | 'month';
}) {
  const isMonth = period === 'month';
  const bodyRows: RowDef[] = [
    {
      label: 'Sen (śr.)',
      cur: current.sleepAvgH,
      prev: previous.sleepAvgH,
      format: fmtHours,
      deltaFormat: (d) => `${d > 0 ? '+' : ''}${Math.round(d * 60)}m`,
      higherIsBetter: true,
    },
    { label: 'HRV (ms)', cur: current.hrvAvg, prev: previous.hrvAvg, format: fmtInt, higherIsBetter: true },
    { label: 'Readiness', cur: current.readinessAvg, prev: previous.readinessAvg, format: fmtInt, higherIsBetter: true },
    { label: 'Kroki / dzień', cur: current.stepsAvg, prev: previous.stepsAvg, format: fmtInt, higherIsBetter: true },
    {
      label: isMonth ? 'Treningi + Sauny (suma)' : 'Treningi + Sauny',
      cur: current.workouts + current.saunas,
      prev: previous.workouts + previous.saunas,
      format: fmtInt,
      higherIsBetter: true,
    },
    { label: 'Kalorie / dzień', cur: current.caloriesAvg, prev: previous.caloriesAvg, format: (v) => `${fmtInt(v)} kcal`, higherIsBetter: false },
    { label: 'Białko / dzień', cur: current.proteinAvg, prev: previous.proteinAvg, format: (v) => `${fmtInt(v)} g`, higherIsBetter: true },
  ];

  const focusRows: RowDef[] = [
    {
      label: 'Ekran (śr./dzień)',
      cur: current.phoneAvgMin,
      prev: previous.phoneAvgMin,
      format: fmtMinHours,
      deltaFormat: (d) => `${d > 0 ? '+' : ''}${(d / 60).toFixed(1).replace('.', ',')}h`,
      higherIsBetter: false,
    },
    {
      label: 'Nocny ekran (śr.)',
      cur: current.lateNightAvgMin,
      prev: previous.lateNightAvgMin,
      format: fmtMin,
      deltaFormat: (d) => `${d > 0 ? '+' : ''}${Math.round(d)}m`,
      higherIsBetter: false,
    },
    { label: 'Odblokowania / dzień', cur: current.unlocksAvg, prev: previous.unlocksAvg, format: fmtInt, higherIsBetter: false },
    { label: 'Impulsy (habit_logs)', cur: current.habitCount, prev: previous.habitCount, format: (v) => `${v}×`, higherIsBetter: false },
  ];

  const executionRows: RowDef[] = [
    { label: 'Power Lista', cur: current.tasksPct, prev: previous.tasksPct, format: (v) => `${v}%`, deltaFormat: (d) => `${d > 0 ? '+' : ''}${d} pp`, higherIsBetter: true },
    { label: 'Ocena dnia (śr.)', cur: current.dayScoreAvg, prev: previous.dayScoreAvg, format: (v) => `${v.toFixed(1).replace('.', ',')}/10`, higherIsBetter: true },
    { label: isMonth ? 'Wydatki miesiąca' : 'Wydatki tygodnia', cur: current.spendPln, prev: previous.spendPln, format: fmtPln, deltaFormat: (d) => `${d > 0 ? '+' : ''}${Math.round(d)} zł`, higherIsBetter: false },
  ];

  return (
    <div className="space-y-2.5 border-t border-border-custom/50 pt-3">
      <div className="flex items-center justify-between text-2xs">
        <span className="font-bold text-text-muted">{isMonth ? 'Ten miesiąc vs poprzednie 28 dni' : 'Ten tydzień vs zeszły'}</span>
        <span className="text-text-muted">teraz · przedtem · zmiana</span>
      </div>
      <GroupTable title="Ciało" rows={bodyRows} />
      <GroupTable title="Uwaga i Impulsy" rows={focusRows} />
      <GroupTable title="Dowożenie i Konto" rows={executionRows} />
    </div>
  );
}
