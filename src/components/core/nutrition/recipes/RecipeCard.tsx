import { Clock, Flame } from 'lucide-react';
import { Pressable } from '../../../ui/ControlPrimitives';
import type { Recipe } from '../../../../lib/recipes/recipeTypes';
import FavoriteButton from './FavoriteButton';
import RecipePhoto from './RecipePhoto';

interface RecipeCardProps {
  recipe: Recipe;
  favorite: boolean;
  layout?: 'tile' | 'row';
  note?: string;
  onOpen: (recipe: Recipe) => void;
  onToggleFavorite: (recipe: Recipe) => void;
}

function minutesOf(recipe: Recipe): number {
  return recipe.prep_time + recipe.cook_time;
}

function recipeLabel(recipe: Recipe): string {
  const air = recipe.is_airfryer_compatible ? ', air fryer' : '';
  return `${recipe.title}, ${recipe.protein} g białka, ${recipe.calories} kcal, ${minutesOf(recipe)} min${air}`;
}

function Meta({ recipe }: { recipe: Recipe }) {
  return (
    <span className="mt-0.5 flex items-center gap-2 text-xs text-text-muted">
      <span className="font-semibold tabular-nums text-text-primary">{recipe.protein} g</span>
      <span className="tabular-nums">{recipe.calories} kcal</span>
      <span className="inline-flex items-center gap-1 tabular-nums"><Clock size={12} aria-hidden="true" />{minutesOf(recipe)} min</span>
      {recipe.is_airfryer_compatible && <Flame size={12} className="text-warning" aria-hidden="true" />}
    </span>
  );
}

export default function RecipeCard({ recipe, favorite, layout = 'tile', note, onOpen, onToggleFavorite }: RecipeCardProps) {
  if (layout === 'row') {
    return (
      <div className="flex items-center gap-1">
        <Pressable onClick={() => onOpen(recipe)} aria-label={recipeLabel(recipe)} className="flex min-h-11 min-w-0 flex-1 items-center gap-3 py-2 text-left">
          <RecipePhoto src={recipe.image} className="h-14 w-14 shrink-0 rounded-lg" />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold leading-snug text-text-primary">{recipe.title}</span>
            <Meta recipe={recipe} />
            {note && <span className="mt-0.5 block text-xs text-text-secondary">{note}</span>}
          </span>
        </Pressable>
        <FavoriteButton active={favorite} title={recipe.title} onToggle={() => onToggleFavorite(recipe)} />
      </div>
    );
  }

  return (
    <div className="relative min-w-0">
      <Pressable onClick={() => onOpen(recipe)} aria-label={recipeLabel(recipe)} className="flex w-full flex-col items-stretch text-left">
        <span className="relative block aspect-square overflow-hidden rounded-lg">
          <RecipePhoto src={recipe.image} className="absolute inset-0 h-full w-full" />
          <span className="absolute inset-x-2 bottom-2 flex items-center gap-1">
            <span className="rounded-full bg-primary px-2 py-0.5 text-2xs font-semibold tabular-nums text-on-accent">{recipe.protein} g</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-surface-solid px-2 py-0.5 text-2xs font-medium tabular-nums text-text-primary">
              <Clock size={11} aria-hidden="true" />{minutesOf(recipe)} min
            </span>
            {recipe.is_airfryer_compatible && (
              <span className="grid h-5 w-5 place-items-center rounded-full bg-surface-solid text-warning">
                <Flame size={11} aria-hidden="true" />
              </span>
            )}
          </span>
        </span>
        <span className="mt-2 line-clamp-2 text-sm font-semibold leading-snug text-text-primary">{recipe.title}</span>
        <span className="mt-0.5 text-xs tabular-nums text-text-muted">{recipe.calories} kcal</span>
        {note && <span className="mt-0.5 block text-xs text-text-secondary">{note}</span>}
      </Pressable>
      <FavoriteButton active={favorite} title={recipe.title} onToggle={() => onToggleFavorite(recipe)} className="absolute right-1.5 top-1.5" />
    </div>
  );
}
