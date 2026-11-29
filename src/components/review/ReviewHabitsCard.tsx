import type { ReviewHabitSummary } from '../../lib/goal/reviewCycle.data';
import { weekdayShort } from '../../lib/goal/reviewWeekInsights';
import Sheet from '../ui/Sheet';

/** Szuflada impulsów / nawyków (habit_logs): ile razy, do czego (bodziec), kiedy i porównanie z zeszłym tygodniem. */
export default function ReviewHabitsSheet({
  open,
  onOpenChange,
  habits,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  habits: ReviewHabitSummary;
}) {
  const diff = habits.count - habits.prevCount;
  const badge =
    habits.count === 0 && habits.prevCount === 0
      ? null
      : diff === 0
        ? <span className="text-2xs text-text-muted">tyle samo co tydz. temu</span>
        : (
          <span className={`text-2xs font-semibold ${diff < 0 ? 'text-success' : 'text-danger'}`}>
            {diff > 0 ? `↗ +${diff}` : `↘ ${diff}`} vs zeszły tydz. ({habits.prevCount}×)
          </span>
        );

  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Impulsy w tym tygodniu" side="bottom" compact aboveFullscreen>
      <div className="space-y-4 pb-2">
        <div className="flex items-center justify-between rounded-xl bg-surface-2/60 p-3">
          <div>
            <span className="block text-2xs text-text-muted">Łącznie w tygodniu</span>
            <span className={`text-lg font-bold tabular-nums ${habits.count === 0 ? 'text-success' : 'text-danger'}`}>
              {habits.count}×
            </span>
          </div>
          {badge}
        </div>

        {habits.count > 0 && (
          <div className="grid grid-cols-2 gap-2 text-2xs">
            <div className="space-y-1 rounded-xl bg-surface-2/40 p-2.5">
              <span className="block font-bold text-text-secondary">Do czego (bodziec)</span>
              {habits.stimuli.map((s) => (
                <div key={s.label} className="flex items-center justify-between gap-1 text-text-primary">
                  <span className="truncate">{s.label}</span>
                  <span className="shrink-0 font-bold tabular-nums">{s.count}×</span>
                </div>
              ))}
            </div>
            <div className="space-y-1 rounded-xl bg-surface-2/40 p-2.5">
              <span className="block font-bold text-text-secondary">Pora dnia</span>
              {habits.timeWindows.map((w) => (
                <div key={w.label} className="flex items-center justify-between gap-1 text-text-primary">
                  <span className="truncate">{w.label}</span>
                  <span className="shrink-0 font-bold tabular-nums">{w.count}×</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {habits.entries.length > 0 && (
          <div className="space-y-1.5">
            <span className="block text-2xs font-bold text-text-muted">Wpisy ({habits.entries.length})</span>
            <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
              {habits.entries.map((e, idx) => (
                <div key={`${e.date}-${e.time}-${idx}`} className="rounded-lg bg-surface-2/40 px-2.5 py-1.5 text-2xs">
                  <div className="flex items-center justify-between font-semibold text-text-primary">
                    <span>{weekdayShort(e.date)} {e.date.slice(8)}.{e.date.slice(5, 7)} {e.time}</span>
                    <span>{e.stimulus}</span>
                  </div>
                  {e.note && <p className="mt-0.5 italic text-text-secondary">„{e.note}”</p>}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Sheet>
  );
}
