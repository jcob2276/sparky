import { CalendarDays } from 'lucide-react';
import { PILLARS, type LadderWeek, type ReviewDay, type ReviewMonthStats, type ReviewWeekSnapshot } from '../../lib/goal/reviewCycle.data';
import { categoryLabel } from '../../lib/finance/expenseCategoryLabel';
import { bestAndWorstDay, weekdayShort } from '../../lib/goal/reviewWeekInsights';
import ReviewScorecard from './ReviewScorecard';
import ReviewSignals from './ReviewSignals';

const comma = (value: number) => value.toString().replace('.', ',');
const dayLabel = (date: string) => `${weekdayShort(date)} ${Number(date.slice(8, 10))}.${date.slice(5, 7)}`;

function scoreCell(score: number | null) {
  if (score == null) return 'bg-surface-2/60 text-text-muted';
  if (score <= 3) return 'bg-danger/70 text-white';
  if (score <= 6) return 'bg-warning/70 text-text-primary';
  return 'bg-success/70 text-white';
}

interface Kpi {
  label: string;
  value: string;
  caption: string;
  /** Zmiana względem poprzednich 28 dni, już sformatowana; null, gdy nie ma z czym porównać. */
  delta: { text: string; good: boolean } | null;
}

function delta(cur: number | null, prev: number | null, higherIsBetter: boolean, format: (d: number) => string) {
  if (cur == null || prev == null) return null;
  const diff = Math.round((cur - prev) * 10) / 10;
  if (diff === 0) return { text: '= jak przedtem', good: true };
  return { text: `${diff > 0 ? '↗' : '↘'} ${format(diff)}`, good: higherIsBetter ? diff > 0 : diff < 0 };
}

const signed = (d: number) => `${d > 0 ? '+' : ''}${comma(d)}`;

function monthKpis(cur: ReviewWeekSnapshot, prev: ReviewWeekSnapshot): Kpi[] {
  return [
    {
      label: 'Ocena dnia',
      value: cur.dayScoreAvg != null ? comma(cur.dayScoreAvg) : '–',
      caption: 'średnio',
      delta: delta(cur.dayScoreAvg, prev.dayScoreAvg, true, signed),
    },
    {
      label: 'Sen',
      value: cur.sleepAvgH != null ? `${comma(cur.sleepAvgH)} h` : '–',
      caption: 'średnio na noc',
      delta: delta(cur.sleepAvgH, prev.sleepAvgH, true, (d) => `${d > 0 ? '+' : ''}${Math.round(d * 60)} min`),
    },
    {
      label: 'Plan dnia',
      value: cur.tasksPct != null ? `${cur.tasksPct}%` : '–',
      caption: 'zadań zrobionych',
      delta: delta(cur.tasksPct, prev.tasksPct, true, (d) => `${signed(d)} pp`),
    },
    {
      label: 'Treningi',
      value: `${cur.workouts}`,
      caption: cur.saunas > 0 ? `+ sauna ×${cur.saunas}` : 'w 4 tygodnie',
      delta: delta(cur.workouts, prev.workouts, true, signed),
    },
  ];
}

function KpiGrid({ kpis }: { kpis: Kpi[] }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {kpis.map((kpi) => (
        <div key={kpi.label} className="space-y-1 rounded-xl border border-border-custom bg-surface p-3 shadow-sm">
          <span className="block text-2xs font-bold text-text-muted">{kpi.label}</span>
          <span className="block text-xl font-bold tabular-nums leading-none text-text-primary">{kpi.value}</span>
          <span className="block text-2xs text-text-secondary">{kpi.caption}</span>
          {kpi.delta && (
            <span className={`block text-2xs font-semibold tabular-nums ${kpi.delta.good ? 'text-success' : 'text-danger'}`}>
              {kpi.delta.text}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

/** 28 dni jak kalendarz: cztery rzędy po tydzień, kolor to ocena dnia. */
function MonthHeatmap({ days, weekNumbers }: { days: ReviewDay[]; weekNumbers: Array<number | null> }) {
  const { best, worst } = bestAndWorstDay(days);
  const rows = [0, 1, 2, 3].map((i) => days.slice(i * 7, i * 7 + 7));
  const rated = days.filter((d) => d.score != null).length;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-2xs">
        <span className="flex items-center gap-1 font-bold text-text-muted">
          <CalendarDays size={12} /> 28 dni · ocena dnia
        </span>
        <span className="text-text-muted">ocenionych: {rated}/28</span>
      </div>
      <div className="grid grid-cols-[auto_repeat(7,minmax(0,1fr))] gap-1">
        <span />
        {rows[0].map((d) => (
          <span key={d.date} className="text-center text-2xs font-semibold text-text-muted">
            {weekdayShort(d.date)}
          </span>
        ))}
        {rows.map((row, i) => (
          <div key={row[0]?.date ?? i} className="contents">
            <span className="flex items-center pr-1 text-2xs text-text-muted">{weekNumbers[i] ? `T${weekNumbers[i]}` : `#${i + 1}`}</span>
            {row.map((d) => (
              <div
                key={d.date}
                title={`${dayLabel(d.date)} · ocena ${d.score ?? 'brak'} · sen ${d.sleepHours != null ? comma(d.sleepHours) : '–'} h · plan ${d.tasksDone}/${d.tasksTotal}`}
                className={`flex aspect-square items-center justify-center rounded-md text-2xs font-bold tabular-nums ${scoreCell(d.score)} ${
                  best?.date === d.date ? 'ring-2 ring-success' : worst?.date === d.date ? 'ring-2 ring-danger' : ''
                }`}
              >
                {d.score ?? '·'}
              </div>
            ))}
          </div>
        ))}
      </div>
      {best && (
        <p className="text-2xs text-text-secondary">
          <span className="font-bold text-success">Najlepszy: {dayLabel(best.date)}</span> · {best.score}/10
          {best.sleepHours != null ? ` · sen ${comma(best.sleepHours)} h` : ''}
          {best.tasksTotal > 0 ? ` · plan ${best.tasksDone}/${best.tasksTotal}` : ''}
        </p>
      )}
      {worst && (
        <p className="text-2xs text-text-secondary">
          <span className="font-bold text-danger">Najsłabszy: {dayLabel(worst.date)}</span> · {worst.score}/10
          {worst.sleepHours != null ? ` · sen ${comma(worst.sleepHours)} h` : ''}
          {worst.tasksTotal > 0 ? ` · plan ${worst.tasksDone}/${worst.tasksTotal}` : ''}
        </p>
      )}
    </div>
  );
}

interface TrendRow {
  label: string;
  values: Array<number | null>;
  format: (v: number) => string;
  higherIsBetter: boolean;
}

/** Tydzień po tygodniu: czy miesiąc szedł w górę, czy się rozjeżdżał. Najlepszy tydzień w wierszu jest wyróżniony. */
function WeekTrend({ weeks, ladderWeeks }: { weeks: ReviewMonthStats['weeks']; ladderWeeks: Array<LadderWeek | undefined> }) {
  const s = weeks.map((w) => w.snapshot);
  const pillarRows: TrendRow[] = PILLARS.map(({ key, label }) => ({
    label: `${label} (ocena)`,
    values: ladderWeeks.map((w) => w?.scores[key] ?? null),
    format: (v: number) => `${v}`,
    higherIsBetter: true,
  }));
  const metricRows: TrendRow[] = [
    { label: 'Ocena dnia', values: s.map((w) => w.dayScoreAvg), format: comma, higherIsBetter: true },
    { label: 'Sen', values: s.map((w) => w.sleepAvgH), format: (v) => `${comma(v)}h`, higherIsBetter: true },
    { label: 'Plan dnia', values: s.map((w) => w.tasksPct), format: (v) => `${v}%`, higherIsBetter: true },
    { label: 'Treningi', values: s.map((w) => w.workouts + w.saunas), format: (v) => `${v}`, higherIsBetter: true },
    { label: 'Ekran / dzień', values: s.map((w) => w.phoneAvgMin), format: (v) => `${comma(Math.round((v / 60) * 10) / 10)}h`, higherIsBetter: false },
    { label: 'Wydatki', values: s.map((w) => (w.spendPln > 0 ? w.spendPln : null)), format: (v) => `${v.toLocaleString('pl-PL')} zł`, higherIsBetter: false },
  ];
  const rows = [...pillarRows, ...metricRows].filter((row) => row.values.some((v) => v != null));

  if (rows.length === 0) return null;

  return (
    <div className="space-y-1">
      <span className="block text-2xs font-bold text-text-muted">Tydzień po tygodniu</span>
      <div className="overflow-x-auto rounded-lg bg-surface-2/35">
        <table className="w-full text-2xs">
          <thead>
            <tr className="text-text-muted">
              <th className="px-2.5 py-1.5 text-left font-semibold" />
              {weeks.map((w, i) => (
                <th key={w.weekStart} className="px-1.5 py-1.5 text-right font-semibold">
                  {ladderWeeks[i] ? `T${ladderWeeks[i]!.number}` : `#${i + 1}`}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border-custom/30">
            {rows.map((row) => {
              const present = row.values.filter((v): v is number => v != null);
              const best = present.length > 1 ? (row.higherIsBetter ? Math.max(...present) : Math.min(...present)) : null;
              return (
                <tr key={row.label}>
                  <td className="whitespace-nowrap px-2.5 py-1.5 font-medium text-text-primary">{row.label}</td>
                  {row.values.map((v, i) => (
                    <td
                      key={i}
                      className={`px-1.5 py-1.5 text-right tabular-nums ${v != null && v === best ? 'font-bold text-success' : 'text-text-secondary'}`}
                    >
                      {v != null ? row.format(v) : '–'}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TopExpenses({ expenses }: { expenses: ReviewMonthStats['expenses'] }) {
  if (expenses.count === 0) return null;
  const top = expenses.categories.slice(0, 4);
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-2xs">
        <span className="font-bold text-text-muted">Na co poszły pieniądze</span>
        <span className="font-bold tabular-nums text-text-primary">{expenses.total.toLocaleString('pl-PL')} zł</span>
      </div>
      <div className="space-y-1">
        {top.map((c) => (
          <div key={c.category} className="space-y-0.5">
            <div className="flex justify-between text-2xs">
              <span className="text-text-secondary">{categoryLabel(c.category)}</span>
              <span className="tabular-nums text-text-muted">
                {c.total.toLocaleString('pl-PL')} zł · {c.count}×
              </span>
            </div>
            <div className="h-1 overflow-hidden rounded-full bg-surface-2">
              <div className="h-full rounded-full bg-primary" style={{ width: `${Math.round((c.total / Math.max(1, expenses.total)) * 100)}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Krok 1 przeglądu miesiąca: 28 dni w liczbach. Kafle z porównaniem do poprzednich 28 dni,
 * kalendarz ocen, trend tydzień po tygodniu, sygnały, pełne porównanie i wydatki.
 */
export default function ReviewMonthMirror({ stats, ladderWeeks }: { stats: ReviewMonthStats; ladderWeeks: Array<LadderWeek | undefined> }) {
  const weekNumbers = ladderWeeks.map((w) => w?.number ?? null);
  return (
    <div className="space-y-4">
      <KpiGrid kpis={monthKpis(stats.current, stats.previous)} />
      <section className="space-y-4 rounded-xl border border-border-custom bg-surface/60 p-4 shadow-sm" aria-label="Miesiąc w liczbach">
        <h3 className="text-xs font-bold text-text-muted">Miesiąc w liczbach</h3>
        <MonthHeatmap days={stats.days} weekNumbers={weekNumbers} />
        <WeekTrend weeks={stats.weeks} ladderWeeks={ladderWeeks} />
        <ReviewSignals context={{ days: stats.days, tasks: stats.tasks }} period="month" />
        <ReviewScorecard current={stats.current} previous={stats.previous} period="month" />
        <TopExpenses expenses={stats.expenses} />
      </section>
    </div>
  );
}
