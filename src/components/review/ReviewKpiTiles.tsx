import { useState } from 'react';
import { Pressable } from '../ui/ControlPrimitives';
import { ChevronRight } from 'lucide-react';
import type { ReviewContext } from '../../lib/goal/reviewCycle.data';
import { weekKpis } from '../../lib/goal/reviewWeekInsights';
import ReviewSleepSheet from './ReviewSleepSheet';

/** Trzy liczby tygodnia: wielka wartość, podpis i cienki pasek. Kafelek snu otwiera szczegóły (REM, głęboki, godziny, wnioski). */
export default function ReviewKpiTiles({ context }: { context: ReviewContext | undefined }) {
  const [sleepOpen, setSleepOpen] = useState(false);
  const kpis = context ? weekKpis(context) : [];
  if (kpis.length === 0) return null;

  const days = context?.days ?? [];
  const hasSleepDetails = days.some((d) => d.sleepHours != null);

  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        {kpis.map((kpi) => {
          const isSleepButton = kpi.key === 'sleep' && hasSleepDetails;
          const inner = (
            <>
              <span className="flex items-center justify-between text-2xs font-bold text-text-muted">
                <span>{kpi.label}</span>
                {isSleepButton && <ChevronRight size={12} className="text-primary" aria-hidden="true" />}
              </span>
              <span className="block text-xl font-bold tabular-nums leading-none text-text-primary">{kpi.value}</span>
              <span className="block text-2xs text-text-secondary">{kpi.caption}</span>
              {kpi.ratio !== null && (
                <div className="h-1 overflow-hidden rounded-full bg-surface-2">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${Math.round(kpi.ratio * 100)}%` }} />
                </div>
              )}
            </>
          );

          if (isSleepButton) {
            return (
              <Pressable
                key={kpi.key}
                type="button"
                onClick={() => setSleepOpen(true)}
                aria-label="Szczegóły snu w tym tygodniu"
                className="space-y-1 rounded-xl border border-border-custom bg-surface p-3 text-left shadow-sm transition-colors hover:border-primary/40 hover:bg-primary/5"
              >
                {inner}
              </Pressable>
            );
          }

          return (
            <div key={kpi.key} className="space-y-1 rounded-xl border border-border-custom bg-surface p-3 shadow-sm">
              {inner}
            </div>
          );
        })}
      </div>

      {hasSleepDetails && <ReviewSleepSheet open={sleepOpen} onOpenChange={setSleepOpen} days={days} wow={context?.wow} />}
    </>
  );
}
