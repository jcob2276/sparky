import { useUserId } from '../../../store/useStore';
import { useWeeklyWinsMap } from '../../../lib/weeklyWinsMap';
import { useDayHistory, useNights } from '../../../lib/screenStatsApi';
import { sphereCompletion, weekOverWeek, weeklyAverages } from '../../../lib/screenStats';
import { getTodayWarsaw } from '../../../lib/date';
import { formatSleepHours } from '../../../lib/todayPicks';

const RADIUS = 15;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Siedem dni jako kółka: ile z planu zrobione, a w środku Twoja ocena dnia (1–10). */
export function RhythmCard() {
  const userId = useUserId() ?? '';
  const today = getTodayWarsaw();
  const { data: days = [] } = useWeeklyWinsMap(userId);
  const done = days.reduce((sum, day) => sum + day.doneCount, 0);
  const planned = days.reduce((sum, day) => sum + day.plannedCount, 0);

  return (
    <section className="day-card day-card--rhythm">
      <div className="day-head"><h2 className="day-h2">Rytm</h2><span className="day-meta">{done} z {planned} zadań · w kółku ocena</span></div>
      <div className="day-week">
        {days.map((day) => (
          <div key={day.date} className="flex flex-col items-center gap-1">
            <span className="day-weekday capitalize" aria-current={day.date === today ? 'date' : undefined}>{day.label === 'sb' ? 'so' : day.label}</span>
            <svg width="38" height="38" viewBox="0 0 38 38" aria-hidden={day.score == null} role={day.score == null ? undefined : 'img'}
              aria-label={day.score == null ? undefined : `${day.date}: ocena dnia ${day.score}`} className="day-green">
              {day.plannedCount
                ? <circle cx="19" cy="19" r={RADIUS} fill="none" stroke="currentColor" strokeOpacity="0.18" strokeWidth="5" />
                : <circle className="day-muted" cx="19" cy="19" r={RADIUS} fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 4" />}
              {day.doneCount > 0 && (
                <circle className="motion-ring" cx="19" cy="19" r={RADIUS} fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round"
                  strokeDasharray={`${(CIRCUMFERENCE * day.doneCount) / Math.max(1, day.plannedCount)} ${CIRCUMFERENCE}`} transform="rotate(-90 19 19)" />
              )}
              {day.score != null && <text className="day-ring-score" x="19" y="19" textAnchor="middle" dominantBaseline="central">{day.score}</text>}
            </svg>
            <span className="day-meta ui-num">{day.plannedCount ? `${day.doneCount}/${day.plannedCount}` : '–'}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Która sfera najczęściej odpada w ostatnich 90 dniach. */
export function DropoffCard() {
  const userId = useUserId() ?? '';
  const { data: days = [] } = useDayHistory(userId, 90);
  const rows = sphereCompletion(days);
  if (!rows.length) return null;
  const weakest = rows.reduce((a, b) => (b.percent < a.percent ? b : a));

  return (
    <section className="day-card">
      <div className="day-head"><h2 className="day-h2">Co najczęściej odpada</h2><span className="day-meta">90 dni</span></div>
      {rows.map((row) => (
        <div key={row.label} className="mt-2 flex items-center gap-3">
          <span className="day-body w-14">{row.label}</span>
          <div className="day-bar-thick" role="progressbar" aria-label={row.label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={row.percent}>
            <div className={row.tone} style={{ width: `${row.percent}%` }} />
          </div>
          <span className="day-meta ui-num w-9 text-right font-bold">{row.percent}%</span>
        </div>
      ))}
      <p className="day-meta mt-3">{DROPOFF_HINT[weakest.label]}</p>
    </section>
  );
}

const DROPOFF_HINT: Record<string, string> = {
  Ciało: 'Zadania z Ciała robisz najrzadziej. Wpisz trening do kalendarza z godziną.',
  Duch: 'Zadania z Ducha robisz najrzadziej.',
  Konto: 'Zadania z Konta robisz najrzadziej.',
  Inne: 'Zadania spoza trzech sfer robisz najrzadziej.',
};

function Trend({ label, tone, text, value, change, changeTone, bars }: { label: string; tone: string; text: string; value: string; change: string | null; changeTone: string; bars: number[] }) {
  const top = Math.max(...bars, 1);
  return (
    <section className="day-card">
      <p className={`day-meta font-bold ${tone}`}>{label}</p>
      <p className="day-body mt-1 font-semibold">{text}</p>
      <div className="day-trend-foot">
        <div>
          <p className="day-trend-value ui-num">{value}</p>
          {change && <p className={`day-meta font-semibold ${changeTone}`}>{change}</p>}
        </div>
        <div className={`day-spark ${tone}`} role="img" aria-label={`${label}, sześć tygodni`}>
          {bars.map((bar, index) => <span key={index} style={{ height: `${Math.max(8, (bar / top) * 100)}%` }} />)}
        </div>
      </div>
    </section>
  );
}

/** Sen i kroki: ten tydzień kontra poprzedni, z sześcioma tygodniami w tle. */
export function TrendCards() {
  const userId = useUserId() ?? '';
  const today = getTodayWarsaw();
  const { data: nights = [] } = useNights(userId);
  const sleep = weekOverWeek(nights, today, 'total_sleep_hours');
  const steps = weekOverWeek(nights, today, 'steps');
  const arrow = (change: number) => (change >= 0 ? '▲' : '▼');
  const number = (value: number) => Math.round(Math.abs(value)).toLocaleString('pl-PL');
  const gap = (hours: number) => {
    const minutes = Math.round(Math.abs(hours) * 60);
    return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
  };

  return (
    <>
      {sleep && (
        <Trend label="Sen" tone="day-blue" bars={weeklyAverages(nights, today, 'total_sleep_hours')}
          text={sleep.change == null ? 'Średnia z ostatnich 7 nocy.' : `Śpisz o ${gap(sleep.change)} ${sleep.change >= 0 ? 'dłużej' : 'krócej'} niż tydzień temu (średnia z 7 nocy).`}
          value={formatSleepHours(sleep.value)} changeTone={(sleep.change ?? 0) >= 0 ? 'day-green' : 'day-orange'}
          change={sleep.change == null ? null : `${arrow(sleep.change)} ${gap(sleep.change)}`} />
      )}
      {steps && (
        <Trend label="Ruch" tone="day-orange" bars={weeklyAverages(nights, today, 'steps')}
          text={steps.change == null ? 'Średnia z ostatnich 7 dni.' : steps.change >= 0 ? 'Chodzisz więcej niż tydzień temu.' : 'Chodzisz mniej niż tydzień temu.'}
          value={number(steps.value)} changeTone={(steps.change ?? 0) >= 0 ? 'day-green' : 'day-orange'}
          change={steps.change == null ? null : `${arrow(steps.change)} ${number(steps.change)} kroków dziennie`} />
      )}
    </>
  );
}
