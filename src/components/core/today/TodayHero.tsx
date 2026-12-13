import { useDailyStrainOura } from '../../../lib/biometricsApi';
import { getTodayWarsaw } from '../../../lib/date';
import { formatSleepHours } from '../../../lib/todayPicks';
import type { DailyWinWithTasks } from '../../lifestyle/usePowerListTypes';
import TodayBrief from '../brief/TodayBrief';

const RADIUS = 13;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function Metric({ percent, tone, value, label }: { percent: number; tone: string; value: string; label: string }) {
  return (
    <div className="flex flex-1 items-center gap-2">
      <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true" className={tone}>
        <circle cx="17" cy="17" r={RADIUS} fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="5" />
        <circle className="motion-ring" cx="17" cy="17" r={RADIUS} fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round"
          strokeDasharray={`${(CIRCUMFERENCE * percent) / 100} ${CIRCUMFERENCE}`} transform="rotate(-90 17 17)" />
      </svg>
      <div>
        <p className="ui-num day-h2 leading-tight">{value}</p>
        <p className="day-meta">{label}</p>
      </div>
    </div>
  );
}

/** Odprawa dnia, a pod nią sen i gotowość z dzisiejszej nocy. */
export default function TodayHero({ userId, todayWin }: { userId: string; todayWin: DailyWinWithTasks | null }) {
  const summary = useDailyStrainOura(userId).data?.day?.summary;
  const fresh = summary && summary.date === getTodayWarsaw() ? summary : null;

  return (
    <section className="day-card">
      <TodayBrief userId={userId} todayWin={todayWin} />
      {fresh && (
        <div className="day-split">
          {fresh.total_sleep_hours != null && (
            <Metric percent={fresh.sleep_score ?? 0} tone="day-blue" value={formatSleepHours(fresh.total_sleep_hours)}
              label={fresh.sleep_score != null ? `sen, wynik ${fresh.sleep_score}` : 'sen'} />
          )}
          {fresh.readiness_score != null && (
            <Metric percent={fresh.readiness_score} tone="day-green" value={String(fresh.readiness_score)} label="regeneracja" />
          )}
        </div>
      )}
    </section>
  );
}
