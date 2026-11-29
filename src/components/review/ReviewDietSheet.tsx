import { useState } from 'react';
import { Pressable } from '../ui/ControlPrimitives';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { ReviewDietSummary } from '../../lib/goal/reviewCycle.data';
import { weekdayShort } from '../../lib/goal/reviewWeekInsights';
import Sheet from '../ui/Sheet';

/** Szuflada diety tygodnia: Efekt weekendu, Top 5 fundamentów oraz Matryca 7 dni (nd–sb). */
export default function ReviewDietSheet({
  open,
  onOpenChange,
  diet,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  diet: ReviewDietSummary;
}) {
  const [logOpen, setLogOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Dieta w tym tygodniu" side="bottom" compact aboveFullscreen>
      <div className="space-y-4 pb-2">
        {/* 1. Efekt weekendu (pn–pt vs nd/sb) */}
        {(diet.weekday.count > 0 || diet.weekend.count > 0) && (
          <div className="space-y-1.5">
            <span className="block text-2xs font-bold text-text-muted">Efekt weekendu (pn–pt vs sob–nd)</span>
            <div className="grid grid-cols-2 gap-2 text-2xs">
              <div className="rounded-xl bg-surface-2/60 p-2.5">
                <span className="block font-bold text-text-secondary">Dni robocze ({diet.weekday.count} dni)</span>
                <span className="mt-1 block text-text-primary">
                  Kcal: <strong>{diet.weekday.avgCalories ?? '—'}</strong>
                </span>
                <span className="block text-text-primary">
                  Białko: <strong>{diet.weekday.avgProtein != null ? `${diet.weekday.avgProtein} g` : '—'}</strong>
                </span>
                {diet.weekday.avgQuality != null && (
                  <span className="block text-text-primary">
                    Jakość: <strong>{diet.weekday.avgQuality}/10</strong>
                  </span>
                )}
              </div>
              <div className="rounded-xl bg-surface-2/60 p-2.5">
                <span className="block font-bold text-text-secondary">Weekend ({diet.weekend.count} dni)</span>
                <span className="mt-1 block text-text-primary">
                  Kcal: <strong>{diet.weekend.avgCalories ?? '—'}</strong>
                </span>
                <span className="block text-text-primary">
                  Białko: <strong>{diet.weekend.avgProtein != null ? `${diet.weekend.avgProtein} g` : '—'}</strong>
                </span>
                {diet.weekend.avgQuality != null && (
                  <span className="block text-text-primary">
                    Jakość: <strong>{diet.weekend.avgQuality}/10</strong>
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 2. Top 5 fundamentów */}
        {diet.topFoundations.length > 0 && (
          <div className="space-y-1.5">
            <span className="block text-2xs font-bold text-text-muted">Top 5 fundamentów (na czym stał tydzień)</span>
            <div className="divide-y divide-border-custom/30 rounded-xl bg-surface-2/40">
              {diet.topFoundations.map((f) => (
                <div key={f.name} className="flex items-center justify-between gap-2 px-3 py-2 text-2xs">
                  <span className="truncate font-semibold text-text-primary">{f.name}</span>
                  <span className="shrink-0 tabular-nums text-text-secondary">
                    {f.count}× · <strong>{f.totalProtein}g B</strong> · {f.totalCalories} kcal
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 3. Matryca 7 dni */}
        <div className="space-y-1.5">
          <span className="block text-2xs font-bold text-text-muted">Matryca 7 dni (nd–sb)</span>
          <div className="divide-y divide-border-custom/30 rounded-xl bg-surface-2/40">
            {diet.days.map((d) => (
              <div key={d.date} className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-3 px-3 py-1.5 text-2xs">
                <span className="font-bold text-text-primary">
                  {weekdayShort(d.date)} {d.date.slice(8)}.{d.date.slice(5, 7)}
                </span>
                <span className="tabular-nums text-text-primary">
                  {d.calories != null ? `${d.calories} kcal` : '—'}
                </span>
                <span className="w-12 text-right tabular-nums text-text-secondary">
                  {d.protein != null ? `${d.protein}g B` : '—'}
                </span>
                <span className="w-10 text-right font-semibold tabular-nums text-text-muted">
                  {d.quality != null ? `${d.quality}/10` : '—'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Zwijany pełny log */}
        {diet.entries.length > 0 && (
          <div className="border-t border-border-custom/40 pt-2">
            <Pressable
              type="button"
              onClick={() => setLogOpen((v) => !v)}
              className="flex w-full items-center justify-between text-2xs font-bold text-text-muted hover:text-text-primary"
            >
              <span>Pełny log ({diet.entries.length} wpisów)</span>
              {logOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </Pressable>
            {logOpen && (
              <div className="mt-2 max-h-52 space-y-1 overflow-y-auto pr-1">
                {diet.entries.map((e, i) => (
                  <div key={`${e.date}-${e.name}-${i}`} className="flex items-center justify-between gap-2 rounded bg-surface-2/40 px-2.5 py-1 text-2xs">
                    <span className="truncate text-text-primary">
                      <span className="mr-1.5 text-text-muted">{weekdayShort(e.date)}</span>
                      {e.name}
                      {e.amount ? ` (${e.amount})` : ''}
                    </span>
                    <span className="shrink-0 tabular-nums text-text-secondary">
                      {e.calories ?? '—'} kcal{e.protein != null ? ` · ${e.protein}g B` : ''}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </Sheet>
  );
}
