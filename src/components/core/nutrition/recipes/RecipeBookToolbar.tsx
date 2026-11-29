import { ChevronLeft, Search, ShoppingBasket, SlidersHorizontal, X } from 'lucide-react';
import { ControlInput, Pressable } from '../../../ui/ControlPrimitives';

interface FilterChip {
  id: string;
  label: string;
}

interface RecipeBookToolbarProps {
  query: string;
  categories: string[];
  category: string | null;
  filterCount: number;
  filtersOpen: boolean;
  chips: FilterChip[];
  basketCount: number;
  onBack: () => void;
  onQuery: (value: string) => void;
  onCategory: (category: string | null) => void;
  onOpenFilters: () => void;
  onOpenBasket: () => void;
  onRemoveChip: (id: string) => void;
}

function CategoryChip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <Pressable
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex h-11 shrink-0 items-center rounded-full px-3.5 text-sm font-medium whitespace-nowrap ${
        active ? 'bg-primary text-on-accent' : 'bg-surface-solid text-text-secondary'
      }`}
    >
      {label}
    </Pressable>
  );
}

export default function RecipeBookToolbar({
  query, categories, category, filterCount, filtersOpen, chips, basketCount,
  onBack, onQuery, onCategory, onOpenFilters, onOpenBasket, onRemoveChip,
}: RecipeBookToolbarProps) {
  return (
    <div className="sticky top-[var(--safe-top)] z-[var(--z-sticky)] -mx-3 space-y-3 bg-background/95 px-3 pb-3 backdrop-blur-[var(--blur-md)]">
      <header className="flex items-center gap-2 pt-2">
        <Pressable onClick={onBack} aria-label="Wróć" className="grid h-11 w-11 place-items-center rounded-full bg-surface-solid text-text-secondary">
          <ChevronLeft size={18} aria-hidden="true" />
        </Pressable>
        <h1 className="text-xl font-semibold tracking-tight text-text-primary">Przepisy</h1>
        <Pressable
          onClick={onOpenBasket}
          aria-label={`Lista zakupów, ${basketCount} przepisów`}
          className="relative ml-auto grid h-11 w-11 place-items-center rounded-full bg-surface-solid text-text-secondary"
        >
          <ShoppingBasket size={18} aria-hidden="true" />
          {basketCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-primary px-1 text-2xs font-bold tabular-nums text-on-accent">{basketCount}</span>
          )}
        </Pressable>
      </header>

      <div className="input flex items-center gap-2 !px-3 !py-0">
        <Search size={16} className="shrink-0 text-text-muted" aria-hidden="true" />
        <ControlInput
          type="search"
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          placeholder="Danie lub składnik"
          aria-label="Szukaj przepisu"
          className="min-w-0 flex-1 bg-transparent"
        />
      </div>

      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pr-5" role="group" aria-label="Kategorie" data-no-swipe-nav="true">
            <CategoryChip label="Wszystkie" active={category === null} onClick={() => onCategory(null)} />
            {categories.map((name) => (
              <CategoryChip key={name} label={name} active={category === name} onClick={() => onCategory(category === name ? null : name)} />
            ))}
          </div>
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-background to-transparent" />
        </div>
        <Pressable
          aria-expanded={filtersOpen}
          aria-label={filterCount > 0 ? `Filtry, ${filterCount} włączone` : 'Filtry'}
          onClick={onOpenFilters}
          className={`inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold ${
            filterCount > 0 ? 'bg-primary text-on-accent' : 'bg-surface-solid text-text-primary'
          }`}
        >
          <SlidersHorizontal size={15} aria-hidden="true" />
          Filtry
          {filterCount > 0 && <span className="tabular-nums">{filterCount}</span>}
        </Pressable>
      </div>

      {chips.length > 0 && (
        <div className="flex flex-wrap gap-1.5" aria-label="Włączone filtry">
          {chips.map((chip) => (
            <Pressable
              key={chip.id}
              onClick={() => onRemoveChip(chip.id)}
              aria-label={`Usuń filtr ${chip.label}`}
              className="inline-flex h-11 items-center gap-1 rounded-full bg-primary/10 px-3 text-sm font-medium text-primary"
            >
              {chip.label}
              <X size={14} aria-hidden="true" />
            </Pressable>
          ))}
        </div>
      )}
    </div>
  );
}
