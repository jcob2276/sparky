import { Check } from 'lucide-react';
import Sheet from '../../../ui/Sheet';
import Button from '../../../ui/Button';
import { Pressable } from '../../../ui/ControlPrimitives';
import type { RecipeQuickFilter } from '../../../../lib/recipes/recipeTypes';
import type { RecipeSort } from '../../../../lib/recipes/sortRecipes';
import { PROTEIN_OPTIONS, SORT_OPTIONS, proteinLevel, type ProteinLevel } from '../../../../lib/recipes/recipeFilterOptions';

interface RecipeFilterSheetProps {
  open: boolean;
  quick: ReadonlySet<RecipeQuickFilter>;
  onlyFavorites: boolean;
  favoriteCount: number;
  sort: RecipeSort;
  resultCount: number;
  onQuick: (key: RecipeQuickFilter, on: boolean) => void;
  onProtein: (level: ProteinLevel) => void;
  onFast: (on: boolean) => void;
  onFavorites: (on: boolean) => void;
  onSort: (sort: RecipeSort) => void;
  onClear: () => void;
  onClose: () => void;
}

function FilterSwitch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (next: boolean) => void }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-3 px-3" onClick={() => onChange(!checked)}>
      <span className="text-sm font-medium text-text-primary">{label}</span>
      <Pressable
        haptic="none"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={(event) => { event.stopPropagation(); onChange(!checked); }}
        className="ios-switch shrink-0 focus-visible:shadow-focus"
        data-on={checked ? 'true' : undefined}
      >
        <span className="ios-switch-knob" />
      </Pressable>
    </div>
  );
}

function Segment<T extends string>({ label, value, options, onChange }: {
  label: string;
  value: T;
  options: { id: T; label: string }[];
  onChange: (id: T) => void;
}) {
  return (
    <div className="space-y-2">
      <p className="px-1 text-sm font-semibold text-text-primary">{label}</p>
      <div className="flex rounded-full bg-surface-2 p-1" role="radiogroup" aria-label={label}>
        {options.map((option) => {
          const selected = option.id === value;
          return (
            <Pressable
              key={option.id}
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(option.id)}
              className={`min-h-11 flex-1 rounded-full px-2 text-xs font-semibold ${selected ? 'bg-surface-solid text-text-primary shadow-xs' : 'text-text-muted'}`}
            >
              {option.label}
            </Pressable>
          );
        })}
      </div>
    </div>
  );
}

export default function RecipeFilterSheet({
  open, quick, onlyFavorites, favoriteCount, sort, resultCount,
  onQuick, onProtein, onFast, onFavorites, onSort, onClear, onClose,
}: RecipeFilterSheetProps) {
  return (
    <Sheet open={open} onOpenChange={(next) => { if (!next) onClose(); }} side="bottom" compact title="Filtry">
      <div className="space-y-5">
        <div className="ios-group divide-y divide-border-custom/20">
          <FilterSwitch label={`Ulubione (${favoriteCount})`} checked={onlyFavorites} onChange={onFavorites} />
          <FilterSwitch label="Air fryer" checked={quick.has('airfryer')} onChange={(on) => onQuick('airfryer', on)} />
          <FilterSwitch label="Low-carb" checked={quick.has('lowCarb')} onChange={(on) => onQuick('lowCarb', on)} />
        </div>
        <Segment label="Białko" value={proteinLevel(quick)} options={PROTEIN_OPTIONS} onChange={onProtein} />
        <Segment
          label="Czas"
          value={quick.has('fast') ? 'fast' : 'any'}
          options={[{ id: 'any', label: 'Dowolnie' }, { id: 'fast', label: 'Do 15 min' }]}
          onChange={(id) => onFast(id === 'fast')}
        />
        <div className="space-y-2">
          <p className="px-1 text-sm font-semibold text-text-primary">Kolejność</p>
          <div className="ios-group divide-y divide-border-custom/20" role="radiogroup" aria-label="Kolejność">
            {SORT_OPTIONS.map((option) => {
              const selected = sort === option.id;
              return (
                <Pressable
                  key={option.id}
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onSort(option.id)}
                  className="flex min-h-11 w-full items-center justify-between px-3 text-left text-sm"
                >
                  <span className={selected ? 'font-semibold text-text-primary' : 'text-text-secondary'}>{option.label}</span>
                  {selected && <Check size={16} className="text-primary" aria-hidden="true" />}
                </Pressable>
              );
            })}
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="tonal" onClick={onClear} className="flex flex-1">Wyczyść</Button>
          <Button onClick={onClose} className="flex flex-[2]">Pokaż {resultCount}</Button>
        </div>
      </div>
    </Sheet>
  );
}
