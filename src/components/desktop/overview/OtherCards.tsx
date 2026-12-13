import { useMedicalData } from '../../medical/hooks/useMedicalData';
import { buildMarkerSeries } from '../../../lib/health/medicalAnalytics';
import { formatShortDateWarsaw, getTodayWarsaw } from '../../../lib/date';
import type { GoalsRow, LenieLogRow, MoveRow, OuraRow, PhoneUsageRow } from '../../../lib/desktopDashboardTypes';
import { habitDays, lateScreenSleep, overdueTodos, upcomingTodos } from '../../../lib/overview';
import { Columns, Figure, OverviewCard } from './OverviewCard';
import { usePortfolioDays } from './useOverviewQueries';

export function TodoCard({ moves }: { moves: MoveRow[] }) {
  const today = getTodayWarsaw();
  const overdue = overdueTodos(moves, today);
  const next = upcomingTodos(moves, today);
  return (
    <OverviewCard title="Przed Tobą" href="/todo" hint="To-do">
      {overdue.length > 0 && <p className="text-xs font-semibold text-error">Po terminie: {overdue.length}</p>}
      {overdue.length + next.length === 0 && <p className="text-sm text-text-muted">Nic z terminem.</p>}
      <ul className="divide-y divide-border-custom">
        {[...overdue.slice(0, 3), ...next].map((move) => (
          <li key={move.id} className="flex items-center justify-between gap-3 py-1.5 text-sm">
            <span className="min-w-0 truncate text-text-primary">{move.title}</span>
            <span className={`shrink-0 text-xs font-semibold ${move.planned_for! < today ? 'text-error' : 'text-text-muted'}`}>{formatShortDateWarsaw(move.planned_for!)}</span>
          </li>
        ))}
      </ul>
    </OverviewCard>
  );
}

export function GoalsCard({ goals }: { goals: GoalsRow | null }) {
  const rows = [
    ['Ciało', goals?.goal_cialo, 'text-success'],
    ['Duch', goals?.goal_duch, 'text-info'],
    ['Konto', goals?.goal_konto, 'text-warning'],
  ] as const;
  return (
    <OverviewCard title="Cele" href="/dashboard?tab=intel" hint="Pamięć">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {rows.map(([name, goal, tone]) => (
          <div key={name} className="rounded-lg bg-surface-2 p-3">
            <p className={`text-xs font-bold ${tone}`}>{name}</p>
            <p className="mt-1 line-clamp-4 text-sm text-text-primary">{goal || 'Brak celu.'}</p>
          </div>
        ))}
      </div>
    </OverviewCard>
  );
}

export function LinkCard({ phone, oura }: { phone: PhoneUsageRow[]; oura: OuraRow[] }) {
  const link = lateScreenSleep(phone, oura);
  const h = (value: number) => `${value.toFixed(1).replace('.', ',')} h`;
  return (
    <OverviewCard title="Co się łączy" hint={link ? `${link.nights} nocy` : undefined} href={link ? undefined : '/korelacje'}>
      {link ? (
        <>
          <p className="text-sm text-text-muted">Sen po dniu z telefonem po 23:00 ponad pół godziny i po pozostałych.</p>
          <div className="flex gap-8">
            <Figure value={h(link.late)} label="z telefonem w nocy" />
            <Figure value={h(link.calm)} label="bez telefonu" />
          </div>
        </>
      ) : <p className="text-sm text-text-muted">Za mało nocy, żeby porównać. Wzorce są w Korelacjach.</p>}
    </OverviewCard>
  );
}

export function MoneyCard({ userId }: { userId: string }) {
  const { data = [] } = usePortfolioDays(userId);
  const recent = data.slice(-7);
  const low = Math.min(...recent.map((day) => day.total)) * 0.98;
  const last = recent.at(-1);
  return (
    <OverviewCard title="Pieniądze" href="/finanse" hint="Portfel">
      {!last ? <p className="text-sm text-text-muted">Brak wyceny portfela.</p> : (
        <>
          <Columns items={recent.map((day) => ({ key: day.date, label: formatShortDateWarsaw(day.date), value: day.total - low, text: (day.total / 1000).toFixed(1).replace('.', ','), tone: 'bg-success' }))} />
          <Figure value={`${Math.round(last.total).toLocaleString('pl')} zł`} label="portfel" />
        </>
      )}
    </OverviewCard>
  );
}

export function HabitCard({ logs }: { logs: LenieLogRow[] }) {
  const count = habitDays(logs, getTodayWarsaw());
  return (
    <OverviewCard title="Nawyki do rzucenia" href="/dashboard?tab=health" hint="Zdrowie">
      <div className="flex gap-8">
        <Figure value={String(count.week)} label="dni w tym tygodniu" />
        <Figure value={String(count.month)} label="w 30 dni" />
      </div>
    </OverviewCard>
  );
}

export function LabsCard({ userId }: { userId: string }) {
  const { labs } = useMedicalData(userId);
  const flagged = buildMarkerSeries(labs).filter((s) => s.latest.flag && !['N', 'normal'].includes(s.latest.flag));
  return (
    <OverviewCard title="Badania poza normą" href="/badania/laboratorium" hint="Laboratorium">
      {flagged.length === 0 ? <p className="text-sm text-text-muted">Nic do powtórki.</p> : (
        <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
          {flagged.slice(0, 6).map((s) => (
            <div key={s.marker_key} className="min-w-0 rounded-lg bg-warning/10 px-3 py-2">
              <p className="truncate text-xs text-text-muted">{s.marker_name}</p>
              <p className="text-lg font-bold text-warning">{s.latest.value}</p>
            </div>
          ))}
        </div>
      )}
    </OverviewCard>
  );
}
