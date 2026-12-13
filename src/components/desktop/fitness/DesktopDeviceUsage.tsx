import { useQuery } from '@tanstack/react-query';
import { MonitorSmartphone } from 'lucide-react';
import { Card } from '../../ui/Card';
import { formatDayLabel, getTodayWarsaw, shiftDateStr } from '../../../lib/date';
import { fetchDeviceUsage, groupUsage, type UsageDevice } from '../../../lib/deviceUsage';
import type { PhoneUsageRow } from '../../../lib/desktopDashboardTypes';
import DesktopPhoneTile from './DesktopPhoneTile';

interface Props {
  userId?: string;
  phoneUsage?: PhoneUsageRow[];
}

const DEVICES: Record<UsageDevice, string> = { iphone: 'iPhone', mac: 'Mac', android: 'Android' };
const time = (min: number) => `${Math.floor(min / 60)}h ${String(min % 60).padStart(2, '0')}m`;

/** Ostatni pełny dzień na każdym urządzeniu i podział na grupy aplikacji; bez danych zostaje kafelek telefonu. */
export default function DesktopDeviceUsage({ userId, phoneUsage }: Props) {
  const today = getTodayWarsaw();
  const { data = [] } = useQuery({
    queryKey: ['device-usage', userId, today],
    queryFn: () => fetchDeviceUsage(userId as string, shiftDateStr(today, -7)),
    enabled: Boolean(userId),
  });

  const day = data.filter((row) => row.date < today).at(-1)?.date;
  if (!day) return <DesktopPhoneTile phoneUsage={phoneUsage} />;

  const rows = data.filter((row) => row.date === day);
  const groups = groupUsage(rows);
  const max = groups[0]?.minutes || 1;
  return (
    <Card variant="surface" padding="1rem" className="space-y-3 border-border-custom bg-surface/30">
      <p className="flex items-center gap-1.5 text-2xs font-bold tracking-wide text-text-muted">
        <MonitorSmartphone size={13} className="text-info" /> Ekrany · {formatDayLabel(day, today, shiftDateStr(today, -1)).toLowerCase()}
      </p>
      <div className="flex gap-6">
        {rows.map((row) => (
          <div key={row.device}>
            <p className="text-2xs text-text-muted">{DEVICES[row.device]}</p>
            <p className="text-2xl font-semibold leading-none text-text-primary">{time(row.total_minutes)}</p>
          </div>
        ))}
      </div>
      <ul className="space-y-2">
        {groups.map((group) => (
          <li key={group.name}>
            <div className="flex items-baseline justify-between gap-3 text-2xs">
              <span className="font-semibold text-text-primary">{group.name}</span>
              <span className="min-w-0 flex-1 truncate text-text-muted">{group.apps.join(', ')}</span>
              <span className="tabular-nums text-text-primary">{time(group.minutes)}</span>
            </div>
            <progress className="usage-bar" value={group.minutes} max={max} aria-label={group.name} />
          </li>
        ))}
      </ul>
    </Card>
  );
}
