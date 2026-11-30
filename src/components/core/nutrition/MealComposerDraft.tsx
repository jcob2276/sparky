import { useMemo, useState } from 'react';
import { BookmarkPlus } from 'lucide-react';
import { ControlInput, Pressable } from '../../ui/ControlPrimitives';
import Button from '../../ui/Button';
import { pluralPl } from '../../../lib/formatPl';
import type { MealDraftItem } from '../../../lib/health/nutritionTracker';
import { draftTotals } from '../../../lib/health/mealPortions';
import { confidenceLabel } from '../../../lib/health/foodLogging';
import MealComposerDraftRow from './MealComposerDraftRow';
import DraftGuidedQuestions from './DraftGuidedQuestions';

const roundG = (v: number) => Math.round(v);

export default function MealComposerDraft({
  items,
  saving,
  rememberedByName,
  loggedTime,
  setLoggedTime,
  memoryName,
  setMemoryName,
  onChange,
  onRemove,
  onSave,
}: {
  items: MealDraftItem[];
  saving: boolean;
  rememberedByName: Map<string, number>;
  loggedTime: string;
  setLoggedTime: (value: string) => void;
  memoryName: string;
  setMemoryName: (value: string) => void;
  onChange: (items: MealDraftItem[]) => void;
  onRemove: (id: string) => void;
  onSave: (rememberIds: Set<string>, memoryName?: string) => void;
}) {
  const [rememberIds, setRememberIds] = useState<Set<string>>(() => new Set(items.map((item) => item.id)));
  const [showTemplateInput, setShowTemplateInput] = useState(() => Boolean(memoryName.trim()));
  // Od razu rozwinięta pozycja, którą trzeba poprawić: jedyna w posiłku albo pierwsza oznaczona „sprawdź”.
  const [expandedId, setExpandedId] = useState<string | null>(() =>
    items.length === 1 ? items[0].id : items.find((item) => confidenceLabel(item) === 'sprawdź')?.id ?? null);
  const totals = useMemo(() => draftTotals(items), [items]);
  const singleItem = items.length === 1;

  return (
    <div className="space-y-3 rounded-xl border border-border-custom bg-surface p-3">
      <div className="ios-sheet-handle" aria-hidden="true" />
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold text-text-primary">Twój posiłek</p>
          <span className="text-2xs tabular-nums text-text-muted">
            {items.length} {pluralPl(items.length, 'pozycja', 'pozycje', 'pozycji')}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <ControlInput
            type="time"
            aria-label="Godzina posiłku"
            value={loggedTime}
            onChange={(event) => setLoggedTime(event.target.value)}
            className="rounded-lg border border-border-custom bg-surface px-2 py-1 text-xs font-bold tabular-nums"
          />
          <Pressable
            type="button"
            onClick={() => setShowTemplateInput((v) => !v)}
            aria-pressed={showTemplateInput}
            title="Zapisz jako szablon"
            aria-label="Zapisz jako szablon"
            className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border transition-colors ${
              showTemplateInput || memoryName.trim()
                ? 'border-primary/40 bg-primary/10 text-primary'
                : 'border-border-custom bg-surface text-text-muted hover:text-text-primary'
            }`}
          >
            <BookmarkPlus size={14} />
          </Pressable>
        </div>
      </div>

      {(showTemplateInput || memoryName.trim().length > 0) && (
        <ControlInput
          value={memoryName}
          onChange={(event) => setMemoryName(event.target.value)}
          placeholder="Nazwa szablonu (opcjonalnie)…"
          className="w-full rounded-lg border border-border-custom bg-surface px-2.5 py-1.5 text-xs"
        />
      )}

      <div className="space-y-2">
        {items.map((item) => (
          <MealComposerDraftRow
            key={item.id}
            item={item}
            rememberedGrams={rememberedByName.get(item.name.trim().toLocaleLowerCase('pl')) ?? null}
            remember={rememberIds.has(item.id)}
            expanded={expandedId === item.id}
            onToggleExpand={() => setExpandedId((cur) => (cur === item.id ? null : item.id))}
            onRememberChange={(value) => setRememberIds((current) => {
              const next = new Set(current);
              if (value) next.add(item.id);
              else next.delete(item.id);
              return next;
            })}
            onChange={(next) => onChange(items.map((candidate) => (candidate.id === item.id ? next : candidate)))}
            onRemove={() => onRemove(item.id)}
          />
        ))}
      </div>

      <DraftGuidedQuestions items={items} onChange={onChange} />

      <div className="space-y-2.5 border-t border-border-custom/50 pt-3">
        {!singleItem && items.length > 1 && (
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold tabular-nums text-text-primary">{roundG(totals.calories)} kcal</span>
            <span className="tabular-nums text-text-muted">
              <span className="meal-macro meal-macro-label" data-macro="protein">{roundG(totals.protein)} B</span>
              {' · '}
              <span className="meal-macro meal-macro-label" data-macro="carbs">
                {items.some((item) => item.carbs != null) ? roundG(totals.carbs) : '—'} W
              </span>
              {' · '}
              <span className="meal-macro meal-macro-label" data-macro="fat">
                {items.some((item) => item.fat != null) ? roundG(totals.fat) : '—'} T
              </span>
            </span>
          </div>
        )}
        <Button
          variant="neutral"
          size="lg"
          onClick={() => onSave(rememberIds, memoryName.trim() || undefined)}
          loading={saving}
          disabled={!items.length}
          className="min-h-14 w-full tabular-nums"
        >
          {singleItem ? `Zapisz posiłek · ${roundG(totals.calories)} kcal` : 'Zapisz posiłek'}
        </Button>
      </div>
    </div>
  );
}
