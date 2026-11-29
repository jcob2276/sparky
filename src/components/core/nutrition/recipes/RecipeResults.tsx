import { Search } from 'lucide-react';
import Spinner from '../../../ui/Spinner';
import EmptyState from '../../../ui/EmptyState';
import type { Recipe } from '../../../../lib/recipes/recipeTypes';
import { sortRecipes, type RecipeSort } from '../../../../lib/recipes/sortRecipes';
import RecipeCard from './RecipeCard';

interface RecipeResultsProps {
  recipes: Recipe[] | null;
  visible: Recipe[];
  sort: RecipeSort;
  rowsOnly?: boolean;
  notes?: Readonly<Record<string, string>>;
  favoriteSet: ReadonlySet<string>;
  emptyFavorites: boolean;
  canClear: boolean;
  onOpen: (recipe: Recipe) => void;
  onToggleFavorite: (recipe: Recipe) => void;
  onClear: () => void;
}

function countLabel(shown: number, total: number): string {
  if (shown !== total) return `${shown} z ${total}`;
  const mod10 = total % 10;
  const mod100 = total % 100;
  const word = total === 1 ? 'przepis' : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14) ? 'przepisy' : 'przepisów';
  return `${total} ${word}`;
}

export default function RecipeResults({
  recipes, visible, sort, rowsOnly = false, notes, favoriteSet, emptyFavorites, canClear, onOpen, onToggleFavorite, onClear,
}: RecipeResultsProps) {
  if (!recipes) return <div className="flex justify-center py-16"><Spinner size="md" /></div>;
  if (visible.length === 0) {
    return (
      <EmptyState
        icon={<Search size={22} aria-hidden="true" />}
        label={emptyFavorites ? 'Brak ulubionych' : 'Nic nie pasuje'}
        description={emptyFavorites ? 'Serce przy przepisie zapisuje je na tym urządzeniu.' : 'Zmień kategorię albo wyczyść filtry.'}
        action={canClear ? { label: 'Wyczyść filtry', onClick: onClear } : undefined}
      />
    );
  }

  if (rowsOnly) {
    return (
      <div className="space-y-3">
        <p className="px-0.5 text-xs text-text-muted">Najpierw porcje, które domykają zostające białko.</p>
        <div className="ios-group divide-y divide-border-custom/20">
          {visible.map((recipe) => (
            <div key={recipe.id} className="px-3">
              <RecipeCard recipe={recipe} layout="row" note={notes?.[recipe.id]} favorite={favoriteSet.has(recipe.id)} onOpen={onOpen} onToggleFavorite={onToggleFavorite} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const ranked = sortRecipes(visible, sort);
  const tiles = sort === 'book' ? ranked.filter((recipe) => recipe.image) : [];
  const rows = sort === 'book' ? ranked.filter((recipe) => !recipe.image) : ranked;

  return (
    <div className="space-y-4">
      <p className="px-0.5 text-xs font-medium tabular-nums text-text-muted">{countLabel(visible.length, recipes.length)}</p>
      {tiles.length > 0 && (
        <div className="grid grid-cols-2 gap-x-3 gap-y-5">
          {tiles.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} layout="tile" favorite={favoriteSet.has(recipe.id)} onOpen={onOpen} onToggleFavorite={onToggleFavorite} />
          ))}
        </div>
      )}
      {rows.length > 0 && (
        <div className="ios-group divide-y divide-border-custom/20">
          {rows.map((recipe) => (
            <div key={recipe.id} className="px-3">
              <RecipeCard recipe={recipe} layout="row" favorite={favoriteSet.has(recipe.id)} onOpen={onOpen} onToggleFavorite={onToggleFavorite} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
