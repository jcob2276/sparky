import { useMemo, useState } from 'react';
import { defaultMealType } from '../../../../lib/health/foodLogging';
import { proposeEatingDay, proteinNote, rankForProteinGap, type DayGap, type DayMeal } from '../../../../lib/recipes/recipeDayPlan';
import type { Recipe } from '../../../../lib/recipes/recipeTypes';
import type { RecipeSort } from '../../../../lib/recipes/sortRecipes';
import { Pressable } from '../../../ui/ControlPrimitives';
import RecipeCard from './RecipeCard';
import RecipeResults from './RecipeResults';

type Intent = 'browse' | 'protein' | 'day';

interface RecipeDaySectionProps {
  gap: DayGap | null;
  loading: boolean;
  missingTarget: boolean;
  failed: boolean;
  catalog: Recipe[] | null;
  visible: Recipe[];
  dayPool: Recipe[];
  sort: RecipeSort;
  favoriteSet: ReadonlySet<string>;
  emptyFavorites: boolean;
  canClear: boolean;
  onOpen: (recipe: Recipe) => void;
  onToggleFavorite: (recipe: Recipe) => void;
  onClear: () => void;
}

function gapCopy(gap: DayGap): string {
  const protein = gap.remainingProtein > 0
    ? `${gap.remainingProtein} g białka`
    : `białko ponad cel o ${Math.abs(gap.remainingProtein)} g`;
  const kcal = gap.remainingKcal > 0
    ? `${gap.remainingKcal} kcal`
    : `kcal ponad cel o ${Math.abs(gap.remainingKcal)}`;
  if (gap.remainingProtein <= 0 && gap.remainingKcal <= 0) return 'Cel białka i kalorii na dziś jest już zjedzony.';
  return `Zostało ${protein} · ${kcal}`;
}

function IntentButton({ label, pressed, disabled, onClick }: { label: string; pressed: boolean; disabled: boolean; onClick: () => void }) {
  return (
    <Pressable
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex h-11 flex-1 items-center justify-center rounded-full px-3 text-sm font-semibold disabled:opacity-[var(--opacity-60)] ${
        pressed ? 'bg-primary text-on-accent' : 'bg-surface-solid text-text-primary'
      }`}
    >
      {label}
    </Pressable>
  );
}

export default function RecipeDaySection({
  gap, loading, missingTarget, failed, catalog, visible, dayPool, sort, favoriteSet, emptyFavorites, canClear, onOpen, onToggleFavorite, onClear,
}: RecipeDaySectionProps) {
  const [intent, setIntent] = useState<Intent>('browse');
  const now = defaultMealType() as DayMeal;
  const proteinList = useMemo(() => (gap && intent === 'protein' ? rankForProteinGap(visible, gap) : null), [gap, intent, visible]);
  const notes = useMemo(() => {
    if (!proteinList || !gap) return undefined;
    return Object.fromEntries(proteinList.map((recipe) => [recipe.id, proteinNote(recipe, gap)]));
  }, [proteinList, gap]);
  const plan = useMemo(() => (gap && intent === 'day' ? proposeEatingDay(dayPool, gap, now) : null), [gap, intent, dayPool, now]);
  const toggle = (next: Intent) => setIntent((current) => (current === next ? 'browse' : next));
  const ready = gap != null;

  return (
    <div className="space-y-4">
      <section className="space-y-3" aria-label="Dzień jedzenia">
        <div>
          <p className="text-xs font-medium text-text-muted">Dziś</p>
          <p className="text-sm font-semibold tabular-nums text-text-primary">
            {loading ? 'Sprawdzam, ile zostało…' : failed ? 'Nie udało się odczytać dnia.' : missingTarget ? 'Brak celu białka na dziś.' : gap ? gapCopy(gap) : 'Zaloguj się, żeby dopasować dzień.'}
          </p>
        </div>
        <div className="flex gap-2">
          <IntentButton label="Domknij białko" pressed={intent === 'protein'} disabled={!ready} onClick={() => toggle('protein')} />
          <IntentButton label="Ułóż dzień" pressed={intent === 'day'} disabled={!ready} onClick={() => toggle('day')} />
        </div>
      </section>
      {plan?.status === 'closed' && <p className="text-sm text-text-muted">Białko na dziś jest domknięte. Książka zostaje do przeglądania.</p>}
      {plan?.status === 'empty' && <p className="text-sm text-text-muted">W tych filtrach nie składa się dzień. Wyczyść je albo domknij samo białko.</p>}
      {plan?.status === 'plan' && gap && (
        <div className="space-y-2">
          <div className="ios-group divide-y divide-border-custom/20">
            {plan.slots.map((slot) => (
              <div key={`${slot.meal}-${slot.recipe.id}`} className="px-3 py-1">
                <p className="pt-2 text-xs font-medium text-text-muted">{slot.label}</p>
                <RecipeCard recipe={slot.recipe} layout="row" favorite={favoriteSet.has(slot.recipe.id)} onOpen={onOpen} onToggleFavorite={onToggleFavorite} />
              </div>
            ))}
          </div>
          <DaySum slots={plan.slots} gap={gap} />
        </div>
      )}
      {intent !== 'day' && (
        <RecipeResults
          recipes={catalog}
          visible={proteinList ?? visible}
        sort={sort}
        rowsOnly={intent === 'protein'}
          notes={notes}
          favoriteSet={favoriteSet}
          emptyFavorites={emptyFavorites}
          canClear={canClear}
          onOpen={onOpen}
          onToggleFavorite={onToggleFavorite}
          onClear={onClear}
        />
      )}
    </div>
  );
}

function DaySum({ slots, gap }: { slots: { recipe: Recipe }[]; gap: DayGap | null }) {
  const protein = slots.reduce((sum, slot) => sum + slot.recipe.protein, 0);
  const kcal = slots.reduce((sum, slot) => sum + slot.recipe.calories, 0);
  const left = gap ? Math.round(gap.remainingProtein - protein) : null;
  return (
    <p className="px-0.5 text-xs tabular-nums text-text-muted">
      Razem {protein} g białka · {kcal} kcal.
      {left != null && left > 0 ? ` Po tym zostanie ${left} g białka.` : left != null ? ' To domyka zostające białko.' : ''}
      {' '}Makra to szacunek na porcję.
    </p>
  );
}
