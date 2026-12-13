import { Beef, Dumbbell, Flame, ThermometerSun } from 'lucide-react';
import { useDayHistory, useNights, useWeekFood } from '../../../lib/screenStatsApi';
import { useWeeklyBodyPulse } from '../../../lib/biometricsApi';
import { fullDays, heatmap, noteDays } from '../../../lib/screenStats';
import { formatDayHeading, formatWeekdayWarsaw, getTodayWarsaw, getWeekStartWarsaw } from '../../../lib/date';
import { formatSleepHours } from '../../../lib/todayPicks';
import { useBodyReminders } from '../../../lib/health/bodyRemindersApi';
import { useCloserTargets } from '../../../lib/closer/closerTargetsApi';
import { useWeekSalesSums } from '../salesNumbers/useWeekSalesSums';
import type { ChronicleGoal } from '../../../lib/chronicle/summaryTypes';

function Hero({ label, tone, value, detail }: { label: string; tone: string; value: string; detail: string }) {
  return (
    <section className="day-card">
      <p className={`day-meta font-bold ${tone}`}>{label}</p>
      <p className="day-stat ui-num mt-1">{value}</p>
      <p className="day-meta">{detail}</p>
    </section>
  );
}

function BodyHero({ userId }: { userId: string }) {
  const { rows } = useBodyReminders(userId);
  const latest = [...rows].sort((a, b) => b.date.localeCompare(a.date));
  const weight = latest.find((row) => row.weight != null);
  const waist = latest.find((row) => row.waist != null);
  return (
    <Hero label="Sylwetka" tone="day-green" value={weight ? `${Number(weight.weight).toFixed(1).replace('.', ',')} kg` : 'Brak pomiaru'}
      detail={[waist && `talia ${waist.waist} cm`, weight && `pomiar ${formatDayHeading(new Date(`${weight.date}T12:00:00Z`))}`].filter(Boolean).join(' · ') || 'Wpisz wagę na ekranie Dziś.'} />
  );
}

/** Ostatni tydzień w skrócie: treningi, sauny i średnie z jedzenia. */
function BodyWeek({ userId }: { userId: string }) {
  const pulse = useWeeklyBodyPulse(userId).data;
  const food = useWeekFood(userId).data;
  const tiles = [
    { label: 'treningi', icon: Dumbbell, tone: 'day-green', value: pulse ? pulse.gymCount + pulse.runCount : null, detail: pulse?.runCount ? `w tym biegi: ${pulse.runCount}` : 'ostatnie 7 dni' },
    { label: 'sauny', icon: ThermometerSun, tone: 'day-orange', value: pulse?.saunaCount ?? null, detail: pulse?.saunaMinutes ? `${pulse.saunaMinutes} min` : 'ostatnie 7 dni' },
    { label: 'kcal dziennie', icon: Flame, tone: 'day-yellow', value: food?.calories ?? null, detail: food ? `z ${food.days} dni z wpisem` : 'brak wpisów' },
    { label: 'g białka', icon: Beef, tone: 'day-blue', value: food?.protein ?? null, detail: food ? 'dziennie' : 'brak wpisów' },
  ];

  return (
    <section className="grid grid-cols-2 gap-3" aria-label="Ciało w ostatnim tygodniu">
      {tiles.map((tile) => (
        <div key={tile.label} className="day-card flex items-center gap-3">
          <span className={`day-sphere ${tile.tone}`}><tile.icon size={18} aria-hidden="true" /></span>
          <div className="min-w-0">
            <p className="day-stat-small ui-num">{tile.value?.toLocaleString('pl-PL') ?? '–'}</p>
            <p className="day-meta font-semibold">{tile.label}</p>
            <p className="day-meta">{tile.detail}</p>
          </div>
        </div>
      ))}
    </section>
  );
}

function SalesHero({ userId }: { userId: string }) {
  const { sums } = useWeekSalesSums(userId, getWeekStartWarsaw(getTodayWarsaw()));
  const targets = useCloserTargets(userId);
  return (
    <Hero label="Sprzedaż w tym tygodniu" tone="day-orange" value={`${sums.appointments} / ${targets.appointments}`}
      detail={`umówień · rozmowy sprzedażowe ${sums.salesCalls} / ${targets.salesCalls}`} />
  );
}

/** Kronika w skrócie: jedna liczba dla sfery, pięć tygodni, własne słowa i ostatnie dni. */
export default function ChronicleCards({ userId, goal }: { userId: string; goal: ChronicleGoal }) {
  const today = getTodayWarsaw();
  const { data: days = [] } = useDayHistory(userId, 90);
  const { data: nights = [] } = useNights(userId);
  const byNight = new Map(nights.map((night) => [night.date, night]));
  const full = fullDays(days);
  const recent = noteDays(days);
  const quote = noteDays(days, 30).find((day) => day.planned > 0 && day.done === day.planned) ?? recent[0];

  return (
    <>
      {goal === 'cialo' && <BodyHero userId={userId} />}
      {goal === 'cialo' && <BodyWeek userId={userId} />}
      {goal === 'duch' && (
        <Hero label="Robię to, co powiedziałem" tone="day-blue" value={`${full.full} z ${full.planned} dni`} detail="z pełną listą zrobioną, ostatnie 90 dni" />
      )}
      {goal === 'konto' && <SalesHero userId={userId} />}

      <section className="day-card">
        <div className="day-head"><h2 className="day-h2">Pięć tygodni</h2><span className="day-meta">im ciemniej, tym więcej zrobione</span></div>
        <div className="day-week">
          {['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'].map((name) => <span key={name} className="day-meta">{name}</span>)}
          {heatmap(days, today).map((cell) => (
            <span key={cell.date} role="img" aria-current={cell.date === today ? 'date' : undefined} aria-label={`${cell.date}: ${cell.planned ? `${cell.done} z ${cell.planned}` : 'brak planu'}`}
              className={`day-cell ${cell.planned ? `day-cell--${Math.min(4, Math.round((cell.done / cell.planned) * 4))}` : 'day-cell--none'}`}>
              {cell.dayOfMonth}
            </span>
          ))}
        </div>
      </section>

      {quote && (
        <section className="day-card day-card--quote">
          <h2 className="day-quote-label">Twoje słowa, warto wrócić</h2>
          <p className="day-quote">„{quote.note}”</p>
          <p className="day-quote-meta">{formatDayHeading(new Date(`${quote.date}T12:00:00Z`))}{quote.planned ? ` · dzień ${quote.done} z ${quote.planned}` : ''}</p>
        </section>
      )}

      {recent.length > 0 && (
        <section className="day-card !py-0.5">
          {recent.map((day) => {
            const night = byNight.get(day.date);
            const chips = [
              night?.total_sleep_hours ? `Sen ${formatSleepHours(night.total_sleep_hours)}` : null,
              night?.steps ? `${night.steps.toLocaleString('pl-PL')} kroków` : null,
              day.planned ? `${day.done} z ${day.planned}` : null,
            ].filter((chip): chip is string => Boolean(chip));
            const weekday = formatWeekdayWarsaw(day.date);
            return (
              <article key={day.date} className="day-entry">
                <div className="w-9 shrink-0 text-center">
                  <p className="day-kicker day-orange">{weekday.slice(0, 3)}</p>
                  <p className="day-stat-small ui-num">{Number(day.date.slice(8))}</p>
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="day-body font-semibold capitalize">{weekday}</h3>
                  <p className="day-note">„{day.note}”</p>
                  <div className="flex flex-wrap gap-1.5">
                    {chips.map((chip) => <span key={chip} className="day-chip">{chip}</span>)}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </>
  );
}
