import { useEffect, useMemo, useState } from 'react';
import { useUserId } from '../../../../store/useStore';
import { filterRecipes } from '../../../../lib/recipes/filterRecipes';
import { isQuickFilter, QUICK_LABEL, sortLabel, type ProteinLevel } from '../../../../lib/recipes/recipeFilterOptions';
import { loadRecipes } from '../../../../lib/recipes/loadRecipes';
import type { Recipe, RecipeQuickFilter } from '../../../../lib/recipes/recipeTypes';
import type { RecipeSort } from '../../../../lib/recipes/sortRecipes';
import RecipeBookToolbar from './RecipeBookToolbar';
import RecipeDaySection from './RecipeDaySection';
import RecipeDetailSheet from './RecipeDetailSheet';
import RecipeFilterSheet from './RecipeFilterSheet';
import RecipeShoppingSheet from './RecipeShoppingSheet';
import { useRecipeBasket } from './useRecipeBasket';
import { useRecipeDayGap } from './useRecipeDayGap';
import { useRecipeFavorites } from './useRecipeFavorites';
import { useLogRecipe } from './useLogRecipe';

interface RecipeBookViewProps {
  onBack: () => void;
}

function withoutQuick(current: ReadonlySet<RecipeQuickFilter>, key: RecipeQuickFilter, on: boolean): Set<RecipeQuickFilter> {
  const next = new Set(current);
  if (on) next.add(key);
  else next.delete(key);
  return next;
}

export default function RecipeBookView({ onBack }: RecipeBookViewProps) {
  const userId = useUserId();
  const [recipes, setRecipes] = useState<Recipe[] | null>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [quick, setQuick] = useState<ReadonlySet<RecipeQuickFilter>>(new Set());
  const [sort, setSort] = useState<RecipeSort>('book');
  const [open, setOpen] = useState<Recipe | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const favorites = useRecipeFavorites();
  const favoriteSet = useMemo(() => new Set(favorites.ids), [favorites.ids]);
  const { logRecipe, saving } = useLogRecipe(userId);
  const basket = useRecipeBasket();
  const basketRecipes = useMemo(() => (recipes ?? []).filter((recipe) => basket.ids.includes(recipe.id)), [recipes, basket.ids]);

  useEffect(() => {
    void loadRecipes().then(setRecipes);
  }, []);

  const categories = useMemo(() => [...new Set((recipes ?? []).map((recipe) => recipe.category))], [recipes]);
  const visible = useMemo(
    () => filterRecipes(recipes ?? [], { query, category, quick, onlyIds: onlyFavorites ? favoriteSet : null }),
    [recipes, query, category, quick, onlyFavorites, favoriteSet],
  );
  const dayPool = useMemo(
    () => filterRecipes(recipes ?? [], { query, category: null, quick, onlyIds: onlyFavorites ? favoriteSet : null }),
    [recipes, query, quick, onlyFavorites, favoriteSet],
  );
  const day = useRecipeDayGap(userId);
  const chips = useMemo(() => {
    const active: { id: string; label: string }[] = [...quick].map((key) => ({ id: key, label: QUICK_LABEL[key] }));
    if (onlyFavorites) active.unshift({ id: 'favorites', label: 'Ulubione' });
    if (sort !== 'book') active.push({ id: 'sort', label: sortLabel(sort) });
    return active;
  }, [quick, onlyFavorites, sort]);
  const sheetFiltersOn = quick.size > 0 || onlyFavorites || sort !== 'book';
  const canClear = query !== '' || category !== null || sheetFiltersOn;

  const clearAll = () => {
    setQuery('');
    setCategory(null);
    setQuick(new Set());
    setOnlyFavorites(false);
    setSort('book');
  };
  const setProtein = (level: ProteinLevel) => setQuick((current) => {
    const next = new Set(current);
    next.delete('protein40');
    next.delete('protein50');
    if (level !== 'any') next.add(level);
    return next;
  });
  const removeChip = (id: string) => {
    if (id === 'favorites') setOnlyFavorites(false);
    else if (id === 'sort') setSort('book');
    else if (isQuickFilter(id)) setQuick((current) => withoutQuick(current, id, false));
  };

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col gap-3 px-3 pb-24">
      <RecipeBookToolbar
        query={query}
        categories={categories}
        category={category}
        filterCount={chips.length}
        filtersOpen={filtersOpen}
        chips={chips}
        basketCount={basket.ids.length}
        onBack={onBack}
        onQuery={setQuery}
        onCategory={setCategory}
        onOpenFilters={() => setFiltersOpen(true)}
        onOpenBasket={() => setListOpen(true)}
        onRemoveChip={removeChip}
      />
      <RecipeDaySection
        gap={day.gap}
        loading={day.loading}
        missingTarget={day.missingTarget}
        failed={day.failed}
        catalog={recipes}
        visible={visible}
        dayPool={dayPool}
        sort={sort}
        favoriteSet={favoriteSet}
        emptyFavorites={onlyFavorites && favorites.ids.length === 0}
        canClear={canClear}
        onOpen={setOpen}
        onToggleFavorite={(recipe) => favorites.toggle(recipe.id)}
        onClear={clearAll}
      />
      <RecipeDetailSheet
        recipe={open}
        saving={saving}
        favorite={open !== null && favoriteSet.has(open.id)}
        onToggleFavorite={(recipe) => favorites.toggle(recipe.id)}
        inBasket={open !== null && basket.ids.includes(open.id)}
        onToggleBasket={(recipe) => basket.toggleRecipe(recipe.id)}
        onClose={() => setOpen(null)}
        onLog={(recipe) => { void logRecipe(recipe).then((ok) => { if (ok) setOpen(null); }); }}
      />
      <RecipeShoppingSheet
        open={listOpen}
        recipes={basketRecipes}
        checked={basket.checked}
        onToggleChecked={basket.toggleChecked}
        onRemoveRecipe={basket.toggleRecipe}
        onClear={basket.clear}
        onClose={() => setListOpen(false)}
      />
      <RecipeFilterSheet
        open={filtersOpen}
        quick={quick}
        onlyFavorites={onlyFavorites}
        favoriteCount={favorites.ids.length}
        sort={sort}
        resultCount={visible.length}
        onQuick={(key, on) => setQuick((current) => withoutQuick(current, key, on))}
        onProtein={setProtein}
        onFast={(on) => setQuick((current) => withoutQuick(current, 'fast', on))}
        onFavorites={setOnlyFavorites}
        onSort={setSort}
        onClear={() => { setQuick(new Set()); setOnlyFavorites(false); setSort('book'); }}
        onClose={() => setFiltersOpen(false)}
      />
    </div>
  );
}
