import { getTodayWarsaw, shiftDateStr } from '../../../lib/date';
import { groupUsage } from '../../../lib/deviceUsage';
import { average, screenDays, shortWeekday, topApps } from '../../../lib/overview';
import { Columns, Figure, Meter, OverviewCard } from './OverviewCard';
import { useDeviceWeek } from './useOverviewQueries';

const hours = (value: number | null) => (value == null ? '—' : `${value.toFixed(1).replace('.', ',')} h`);
const DEVICES = [['iphone', 'iPhone'], ['mac', 'Mac']] as const;

/** Siedem pełnych dni na obu urządzeniach i na co poszedł czas. */
export function ScreenWeekCard({ userId, href }: { userId: string; href?: string }) {
  const today = getTodayWarsaw();
  const { data = [] } = useDeviceWeek(userId);
  const days = screenDays(data, today);
  const known = (device: 'iphone' | 'mac') => average(days.map((day) => day[device]).filter((v) => v > 0));
  const groups = groupUsage(data.filter((row) => row.date < today));

  return (
    <OverviewCard title="Ekrany" hint={href ? 'Więcej' : '7 dni'} href={href}>
      {groups.length === 0 ? <p className="text-sm text-text-muted">Brak danych z urządzeń.</p> : (
        <>
          <Columns items={days.map((day) => ({ key: day.date, label: shortWeekday(day.date), value: day.iphone, extra: day.mac, text: String(Math.round(day.iphone + day.mac)) }))} />
          <div className="flex gap-6">
            <Figure value={hours(known('iphone'))} label="iPhone dziennie" tone="text-info" />
            <Figure value={hours(known('mac'))} label="Mac dziennie (szary)" />
          </div>
          <ul className="space-y-1.5">
            {groups.map((group) => <Meter key={group.name} label={group.name} value={group.minutes} max={groups[0].minutes} text={hours(group.minutes / 60)} />)}
          </ul>
        </>
      )}
    </OverviewCard>
  );
}

export function TopAppsCards({ userId }: { userId: string }) {
  const since = shiftDateStr(getTodayWarsaw(), -7);
  const { data = [] } = useDeviceWeek(userId);
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {DEVICES.map(([device, name]) => {
        const apps = topApps(data.filter((row) => row.date < getTodayWarsaw()), device, since);
        return (
          <OverviewCard key={device} title={name} hint="godziny w 7 dni">
            {apps.length === 0 ? <p className="text-sm text-text-muted">Brak danych.</p> : (
              <ul className="space-y-1.5">
                {apps.map((app) => <Meter key={app.name} label={app.name} value={app.hours} max={apps[0].hours} text={hours(app.hours)} />)}
              </ul>
            )}
          </OverviewCard>
        );
      })}
    </div>
  );
}
