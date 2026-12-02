import { Moon } from 'lucide-react';
import { pluralPl } from '../../../lib/formatPl';
import { LATE_MEAL_MINUTE, type LateMealSleepResult } from '../../../lib/health/lateMealSleep';

const hh = (minutes: number) => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;

/** Czy późna kolacja kosztuje głęboki sen. Pokazuje różnicę, a „poza szumem” tylko gdy przekracza Twoje zwykłe wahania. */
export default function LateMealSleepCard({ result }: { result: LateMealSleepResult }) {
  const worse = result.diffMin > 0;
  const verdict = result.beyondNoise
    ? worse ? 'Po późnej kolacji głębokiego snu jest wyraźnie mniej.' : 'Po późnej kolacji głęboki sen wypada nie gorzej.'
    : 'Różnica mieści się w zwykłych wahaniach, więc na razie to nie jest wzorzec.';
  return (
    <section className="space-y-1.5 border-t border-border-custom/40 pt-2.5" aria-label="Kolacja a głęboki sen">
      <div className="flex items-center gap-2">
        <Moon size={13} className="shrink-0 text-primary" aria-hidden="true" />
        <span className="text-xs font-semibold text-text-secondary">Kolacja po {hh(LATE_MEAL_MINUTE)} a głęboki sen</span>
      </div>
      <p className="text-xs leading-snug text-text-primary">
        <span className="font-bold tabular-nums">{hh(result.lateDeepMin)}</span> po późnej kolacji ({result.lateNights} {pluralPl(result.lateNights, 'noc', 'noce', 'nocy')}) kontra{' '}
        <span className="font-bold tabular-nums">{hh(result.earlyDeepMin)}</span> po wcześniejszej ({result.earlyNights} {pluralPl(result.earlyNights, 'noc', 'noce', 'nocy')}).
      </p>
      <p className="text-2xs leading-snug text-text-muted">
        {verdict} Twoje zwykłe wahania to ok. {result.spreadMin} min. To zależność, nie dowód przyczyny.
      </p>
    </section>
  );
}
