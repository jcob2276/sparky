import { FlaskConical } from 'lucide-react';
import { Pressable } from '../../ui/ControlPrimitives';
import { pluralPl } from '../../../lib/formatPl';
import type { LateMealExperimentApi } from './hooks/useLateMealExperiment';

const min = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;

/** Eksperyment na sobie: 14 dni bez jedzenia po 21:00 i co to zrobiło z głębokim snem. */
export default function LateMealExperimentCard({ api }: { api: LateMealExperimentApi }) {
  const { experiment, start, stop } = api;
  if (!experiment) {
    return (
      <section className="flex items-center gap-2 border-t border-border-custom/40 pt-2.5" aria-label="Eksperyment">
        <FlaskConical size={13} className="shrink-0 text-primary" aria-hidden="true" />
        <span className="min-w-0 flex-1 text-xs text-text-secondary">Sprawdź, czy 14 dni bez jedzenia po 21:00 poprawi głęboki sen.</span>
        <Pressable variant="ghost" onClick={() => void start()} className="shrink-0 text-xs font-semibold text-primary">Zacznij</Pressable>
      </section>
    );
  }
  const s = experiment.status;
  const done = s.dayNumber >= s.totalDays;
  const result = s.diffMin == null
    ? `Wynik pojawi się po 7 nocach z danymi snu (jest ${s.treatmentNights}).`
    : `Głęboki sen ${s.diffMin >= 0 ? '+' : '−'}${Math.abs(s.diffMin)} min wobec ${s.baselineDeepMin != null ? min(s.baselineDeepMin) : '–'} sprzed eksperymentu. ${s.beyondNoise ? 'To więcej niż zwykłe wahania.' : 'Mieści się w zwykłych wahaniach.'}`;
  return (
    <section className="space-y-1.5 border-t border-border-custom/40 pt-2.5" aria-label="Eksperyment: bez jedzenia po 21:00">
      <div className="flex items-center gap-2">
        <FlaskConical size={13} className="shrink-0 text-primary" aria-hidden="true" />
        <span className="flex-1 text-xs font-semibold text-text-secondary">Eksperyment: bez jedzenia po 21:00</span>
        <span className="text-2xs tabular-nums text-text-muted">dzień {s.dayNumber}/{s.totalDays}</span>
      </div>
      <p className="text-xs leading-snug text-text-primary">
        Dotrzymane w <span className="font-bold tabular-nums">{s.adherentDays}</span> z {s.loggedDays} {pluralPl(s.loggedDays, 'dnia', 'dni', 'dni')} z wpisami. {result}
      </p>
      <div className="flex gap-3">
        {done && <Pressable variant="ghost" onClick={() => void stop('finished')} className="text-xs font-semibold text-primary">Zakończ</Pressable>}
        <Pressable variant="ghost" onClick={() => void stop('abandoned')} className="text-xs text-text-muted">Przerwij</Pressable>
      </div>
    </section>
  );
}
