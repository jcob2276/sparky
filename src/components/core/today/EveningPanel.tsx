import { Moon } from 'lucide-react';
import { useTodayCalendarEvents } from '../../calendar/hooks/useTodayCalendarEvents';
import { formatTimeWarsaw, formatWeekdayWarsaw, getTodayWarsaw, shiftDateStr } from '../../../lib/date';
import { bedtimeBefore } from '../../../lib/todayPicks';
import { Pressable } from '../../ui/ControlPrimitives';
import DayEvents from './DayEvents';
import type { DayPlanProps } from './DayTasks';

/** Pierwsza godzina jutra i pora, żeby odłożyć telefon. */
export function EveningHeadline({ userId }: { userId: string }) {
  const { events } = useTodayCalendarEvents(userId, shiftDateStr(getTodayWarsaw(), 1));
  const first = events[0] ? formatTimeWarsaw(events[0].start_time) : null;
  return (
    <section className="day-night">
      <p className="day-night-label"><Moon size={16} aria-hidden="true" />Wieczór</p>
      <p className="day-lead mt-2">
        {first
          ? `Jutro pierwsze o ${first}. Zgaś telefon o ${bedtimeBefore(first)}, żeby przespać 7 i pół godziny.`
          : 'Jutro nic w kalendarzu. Zgaś telefon o 23:00.'}
      </p>
    </section>
  );
}

/** Jutrzejszy kalendarz i „Zamknij dzień”. */
export default function EveningPanel({ userId, plan }: { userId: string; plan: DayPlanProps }) {
  const tomorrow = shiftDateStr(getTodayWarsaw(), 1);
  const { events } = useTodayCalendarEvents(userId, tomorrow);

  return (
    <>
      <DayEvents title="Jutro w kalendarzu" meta={formatWeekdayWarsaw(`${tomorrow}T12:00:00Z`)} events={events} empty="Pusto." />

      <Pressable className="day-pill day-pill--primary" onClick={() => plan.onOpenShutdown?.()}>Zamknij dzień</Pressable>
    </>
  );
}
