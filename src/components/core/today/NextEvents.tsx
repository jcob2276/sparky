import { useTodayCalendarEvents } from '../../calendar/hooks/useTodayCalendarEvents';
import { getTodayWarsaw } from '../../../lib/date';
import DayEvents from './DayEvents';

/** Maksymalnie dwa najbliższe wydarzenia dzisiejszego dnia. */
export default function NextEvents({ userId }: { userId: string }) {
  const { events, isPast } = useTodayCalendarEvents(userId, getTodayWarsaw());
  return <DayEvents title="Następne" meta="dziś" events={events.filter((event) => !isPast(event)).slice(0, 2)} empty="Nic więcej w kalendarzu na dziś." />;
}
