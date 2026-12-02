import { Bookmark, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Pressable } from '../../ui/ControlPrimitives';
import type { MealDraftItem } from '../../../lib/health/nutritionTracker';
import {
  DRAFT_UNIT_OPTIONS,
  PORTION_UNIT_LABELS,
  applyPortionState,
  buildPortionChips,
  inferPortionState,
  scaleDraftItem,
  switchPortionUnit,
  type PortionState,
  type PortionUnit,
} from '../../../lib/health/mealPortions';
import { confidenceLabel } from '../../../lib/health/foodLogging';
import MealDraftPortionControls from './MealDraftPortionControls';
import MealDraftChips from './MealDraftChips';
import MealDraftRowSummary from './MealDraftRowSummary';
import { pieceWeightHint } from '../../../lib/health/pieceWeights';

const roundG = (v: number) => Math.round(v);

export default function MealComposerDraftRow({
  item,
  rememberedGrams,
  remember,
  expanded = true,
  onToggleExpand,
  onRememberChange,
  onChange,
  onRemove,
}: {
  item: MealDraftItem;
  rememberedGrams?: number | null;
  remember: boolean;
  expanded?: boolean;
  onToggleExpand?: () => void;
  onRememberChange: (value: boolean) => void;
  onChange: (item: MealDraftItem) => void;
  onRemove: () => void;
}) {
  const [portion, setPortion] = useState(() => inferPortionState(item));
  const [rawInput, setRawInput] = useState<string>(() =>
    portion.unit === 'g' ? String(Math.round(portion.quantity)) : String(portion.quantity)
  );
  const badge = confidenceLabel(item);
  const chips = useMemo(() => buildPortionChips(item, rememberedGrams, portion), [item, rememberedGrams, portion]);

  const applyPortion = (next: PortionState) => {
    setPortion(next);
    setRawInput(next.unit === 'g' ? String(Math.round(next.quantity)) : String(next.quantity));
    onChange(applyPortionState(item, next));
  };

  const onQuantityChange = (quantity: number) => {
    const next = { ...portion, quantity };
    setPortion(next);
    onChange(applyPortionState(item, next));
  };

  const onUnitChange = (unit: PortionUnit) => {
    const next = switchPortionUnit(item, unit);
    applyPortion(next);
  };

  const onGramsDirect = (grams: number) => {
    const next = scaleDraftItem(item, grams);
    const nextPortion = { unit: 'g' as const, quantity: grams, gramsPerUnit: 1 };
    setPortion(nextPortion);
    onChange(applyPortionState(next, nextPortion));
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setRawInput(val);

    const normalized = val.replace(',', '.').trim();
    if (normalized === '') {
      if (portion.unit === 'g') onGramsDirect(0);
      else onQuantityChange(0);
      return;
    }

    const num = parseFloat(normalized);
    if (!isNaN(num) && num >= 0) {
      if (portion.unit === 'g') onGramsDirect(Math.round(num));
      else onQuantityChange(num);
    }
  };

  const handleStep = (direction: -1 | 1) => {
    const current = parseFloat(rawInput.replace(',', '.')) || 0;
    const step = portion.unit === 'g' ? (current >= 100 ? 10 : 5) : 1;
    const next = Math.max(0, portion.unit === 'g' ? Math.round(current + direction * step) : Math.round((current + direction * step) * 10) / 10);
    setRawInput(String(next));
    if (portion.unit === 'g') onGramsDirect(next);
    else onQuantityChange(next);
  };

  const handleClear = () => {
    setRawInput('');
    if (portion.unit === 'g') onGramsDirect(0);
    else onQuantityChange(0);
  };

  const primaryUnits = useMemo(() => {
    const list: PortionUnit[] = ['g'];
    if (portion.unit !== 'g') {
      list.push(portion.unit);
    } else {
      const inferred = inferPortionState(item).unit;
      if (inferred !== 'g') list.push(inferred);
    }
    if (!list.includes('package') && list.length < 3) list.push('package');
    return list;
  }, [portion.unit, item]);

  const otherUnits = useMemo(() => {
    return DRAFT_UNIT_OPTIONS.filter((u) => !primaryUnits.includes(u));
  }, [primaryUnits]);

  const pieceHint = pieceWeightHint(item.name, item.grams);
  const isEstimate = item.parseMeta?.macroSource === 'llm_estimate';
  const unitLabel = portion.unit === 'g' ? 'g' : PORTION_UNIT_LABELS[portion.unit];
  const portionSummary = portion.unit === 'g'
    ? `${isEstimate ? '~' : ''}${roundG(item.grams)} g`
    : `${rawInput || '0'} ${unitLabel} · ${isEstimate ? '~' : ''}${roundG(item.grams)} g`;

  return (
    <div className="rounded-xl border border-border-custom/70 bg-surface/80 p-3 space-y-2.5 animate-fade-in">
      <div className="flex items-start justify-between gap-2">
        <MealDraftRowSummary
          item={item}
          badge={badge}
          portionSummary={portionSummary}
          expanded={expanded}
          onToggleExpand={onToggleExpand}
          pieceHint={pieceHint}
          onUsePiece={pieceHint ? () => applyPortion({ unit: 'piece', quantity: 1, gramsPerUnit: pieceHint.grams }) : undefined}
        />

        <Pressable
          variant="ghost"
          onClick={onRemove}
          aria-label={`Usuń ${item.name}`}
          className="flex min-h-9 min-w-9 shrink-0 items-center justify-center p-1 text-text-muted hover:text-danger"
        >
          <Trash2 size={14} />
        </Pressable>
      </div>

      {expanded && (
        <div className="space-y-2.5 border-t border-border-custom/40 pt-2.5">
          <MealDraftChips chips={chips.slice(0, 4)} portion={portion} onSelectChip={applyPortion} />

          <MealDraftPortionControls
            portion={portion}
            rawInput={rawInput}
            itemName={item.name}
            primaryUnits={primaryUnits}
            otherUnits={otherUnits}
            onStep={handleStep}
            onInputChange={handleInputChange}
            onClear={handleClear}
            onUnitChange={onUnitChange}
          />

          <Pressable
            type="button"
            onClick={() => onRememberChange(!remember)}
            aria-pressed={remember}
            className={`inline-flex items-center gap-1.5 text-2xs font-medium transition-colors ${
              remember ? 'text-primary' : 'text-text-muted hover:text-text-primary'
            }`}
          >
            <Bookmark size={12} className={remember ? 'fill-current' : ''} />
            {remember ? 'Zapamiętam tę porcję' : 'Zapamiętaj tę porcję'}
          </Pressable>
        </div>
      )}
    </div>
  );
}
