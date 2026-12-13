import { formatTimeWarsaw, formatWeekdayWarsaw } from '../../../lib/date';
import type { OuraRow } from '../../../lib/desktopDashboardTypes';
import { average, shortWeekday, sleepNights } from '../../../lib/overview';
import { Columns, Figure, OverviewCard } from './OverviewCard';
import { useBedtimes } from './useOverviewQueries';

export function SleepCard({ oura }: { oura: OuraRow[] }) {
  const nights = sleepNights(oura);
  const week = average(nights.slice(-7).map((night) => night.hours));
  const last = nights.at(-1);
  return (
    <OverviewCard title="Sen" hint={`${nights.length} nocy`}>
      <Columns items={nights.map((night) => ({
        key: night.date, label: shortWeekday(night.date), value: night.hours, text: night.hours.toFixed(1).replace('.', ','),
        tone: night.hours >= 7 ? 'bg-info' : night.hours >= 6 ? 'bg-info/50' : 'bg-warning',
      }))} />
      <div className="flex gap-6">
        <Figure value={week == null ? '—' : `${week.toFixed(1).replace('.', ',')} h`} label="średnio z 7 nocy" />
        <Figure value={last?.hrv == null ? '—' : String(Math.round(last.hrv))} label="HRV ostatnio" />
        <Figure value={last?.rhr == null ? '—' : String(Math.round(last.rhr))} label="tętno spocz." />
      </div>
    </OverviewCard>
  );
}

export function BedtimeCard({ userId }: { userId: string }) {
  const { data = [] } = useBedtimes(userId);
  const nights = data.map((row) => ({ ...row, time: formatTimeWarsaw(row.bedtime) }));
  // „Przed 23:00” to wieczór między 18:00 a 22:59 — 00:30 jest już po czasie.
  const onTime = nights.filter((night) => night.time >= '18:00' && night.time < '23:00').length;
  return (
    <OverviewCard title="O której idziesz spać" hint="cel: przed 23:00">
      {nights.length === 0 ? <p className="text-sm text-text-muted">Brak nocy z Oury.</p> : (
        <>
          <Figure value={`${onTime} z ${nights.length}`} label="nocy w łóżku przed 23:00" tone={onTime ? 'text-success' : 'text-warning'} />
          <ul className="space-y-1">
            {nights.map((night) => (
              <li key={night.date} className="flex justify-between text-xs">
                <span className="text-text-muted">{formatWeekdayWarsaw(night.date)}</span>
                <span className="font-semibold tabular-nums text-text-primary">{night.time}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </OverviewCard>
  );
}
