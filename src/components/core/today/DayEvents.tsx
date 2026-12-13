import type { CalendarAgendaEvent } from '../../../lib/calendarAgendaApi';
import { formatTimeWarsaw } from '../../../lib/date';

const BARS = [
  { match: /^cialo/, className: 'day-bg-green' },
  { match: /^konto|praca|work/, className: 'day-bg-orange' },
];
const bar = (category: string | null) => BARS.find((item) => item.match.test(category ?? ''))?.className ?? '';

function duration(event: CalendarAgendaEvent) {
  const minutes = Math.round((Date.parse(event.end_time) - Date.parse(event.start_time)) / 60_000);
  if (minutes <= 0) return '';
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ''}`;
}

export default function DayEvents({ title, meta, events, empty }: { title: string; meta: string; events: CalendarAgendaEvent[]; empty: string }) {
  return (
    <section className="day-card">
      <div className="day-head"><h2 className="day-h2">{title}</h2><span className="day-meta">{meta}</span></div>
      {events.length === 0 && <p className="day-meta">{empty}</p>}
      {events.map((event) => (
        <div key={`${event.start_time}-${event.summary}`} className="day-event">
          <span className="ui-num day-meta w-11 shrink-0 font-semibold">{formatTimeWarsaw(event.start_time)}</span>
          <span className={`day-event-bar ${bar(event.category)}`} />
          <div className="min-w-0">
            <p className="day-body font-semibold">{event.summary || 'Wydarzenie'}</p>
            <p className="day-meta">{duration(event)}</p>
          </div>
        </div>
      ))}
    </section>
  );
}
