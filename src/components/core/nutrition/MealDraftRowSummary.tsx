import { useState } from 'react';
import { ChevronDown, ChevronUp, Info } from 'lucide-react';
import { Pressable } from '../../ui/ControlPrimitives';
import type { MealDraftItem } from '../../../lib/health/nutritionTracker';
import type { PieceHint } from '../../../lib/health/pieceWeights';

const roundG = (v: number) => Math.round(v);

interface Props {
  item: MealDraftItem;
  badge: string | null;
  portionSummary: string;
  expanded: boolean;
  onToggleExpand?: () => void;
  /** Podpowiedź, gdy masa wygląda na wagę ze skórką albo za dużą sztukę. */
  pieceHint?: PieceHint | null;
  onUsePiece?: () => void;
}

/** Zwinięty widok pozycji szkicu: nazwa, porcja (stuknięcie rozwija edycję), kcal i makra, założenia na żądanie. */
export default function MealDraftRowSummary({ item, badge, portionSummary, expanded, onToggleExpand, pieceHint, onUsePiece }: Props) {
  const [infoOpen, setInfoOpen] = useState(false);
  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-1.5">
        <p className="truncate text-sm font-bold text-text-primary">{item.name}</p>
        {item.assumptions?.length ? (
          <Pressable
            type="button"
            onClick={() => setInfoOpen((v) => !v)}
            aria-expanded={infoOpen}
            aria-label="Szczegóły przeliczenia porcji"
            className={`grid h-7 w-7 shrink-0 place-items-center rounded-full transition-colors ${infoOpen ? 'text-primary' : 'text-text-muted hover:text-text-primary'}`}
          >
            <Info size={13} />
          </Pressable>
        ) : null}
        {badge === 'sprawdź' && (
          <span className="shrink-0 rounded bg-warning/15 px-1.5 py-0.5 text-2xs font-bold text-warning">sprawdź</span>
        )}
      </div>

      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
        {onToggleExpand ? (
          <Pressable
            type="button"
            onClick={onToggleExpand}
            aria-expanded={expanded}
            aria-label={`Porcja ${portionSummary}, ${expanded ? 'zwiń' : 'zmień'}`}
            className="inline-flex min-h-8 items-center gap-1 rounded-full border border-border-custom/70 bg-surface-2/60 px-2.5 text-xs font-semibold tabular-nums text-text-primary hover:border-primary/40"
          >
            <span>{portionSummary}</span>
            {expanded ? <ChevronUp size={12} className="text-text-muted" /> : <ChevronDown size={12} className="text-text-muted" />}
          </Pressable>
        ) : (
          <span className="text-xs font-semibold tabular-nums text-text-secondary">{portionSummary}</span>
        )}
        <div className="flex items-baseline gap-2 text-xs tabular-nums">
          <span className="font-bold text-text-primary">{roundG(item.calories)} kcal</span>
          <span className="text-2xs text-text-muted">
            <span className="meal-macro meal-macro-label" data-macro="protein">{roundG(item.protein)} B</span>
            {' · '}
            <span className="meal-macro meal-macro-label" data-macro="carbs">{item.carbs == null ? '—' : roundG(item.carbs)} W</span>
            {' · '}
            <span className="meal-macro meal-macro-label" data-macro="fat">{item.fat == null ? '—' : roundG(item.fat)} T</span>
          </span>
        </div>
      </div>

      {pieceHint && onUsePiece && (
        <Pressable
          type="button"
          onClick={onUsePiece}
          className="mt-1.5 flex min-h-9 w-full items-center rounded-lg bg-primary/10 px-2.5 text-left text-2xs font-semibold leading-snug text-primary"
        >
          Zwykle 1 {pieceHint.label} to ok. {pieceHint.grams} g{pieceHint.note ? ` (${pieceHint.note})` : ''}. Ustaw 1 szt
        </Pressable>
      )}
      {infoOpen && item.assumptions?.length ? (
        <p className="mt-1.5 rounded-lg bg-warning/10 px-2.5 py-1.5 text-2xs leading-snug text-warning">{item.assumptions.join(' · ')}</p>
      ) : null}
    </div>
  );
}
