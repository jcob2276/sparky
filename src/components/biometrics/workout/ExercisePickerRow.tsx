import { SlidersHorizontal } from 'lucide-react';
import { Pressable } from '../../ui/ControlPrimitives';
import ExerciseThumb from './ExerciseThumb';
import type { ExerciseMatch } from './useExerciseSearch';

/** Klucze tagów bywają skrócone; na liście pokazujemy pełne nazwy. */
const MUSCLE_LABEL: Record<string, string> = { 'dwugłowe ud': 'dwugłowe uda' };

interface ExercisePickerRowProps {
  item: ExerciseMatch;
  onSelect: (item: ExerciseMatch) => void;
  /** Ustawienia ćwiczenia (przerwa, notatka, zamienniki) bez dodawania go do treningu. */
  onEdit?: (item: ExerciseMatch) => void;
}

export default function ExercisePickerRow({ item, onSelect, onEdit }: ExercisePickerRowProps) {
  const muscles = item.tags.filter((t) => t !== 'plyo' && t !== 'wellness').slice(0, 3).map((t) => MUSCLE_LABEL[t] ?? t);
  const meta = [item.equipment, muscles.length ? muscles.join(' · ') : null]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="flex items-center">
      <Pressable
        type="button"
        onClick={() => onSelect(item)}
        className="tren-picker-row flex min-w-0 flex-1 items-center gap-3 py-2.5 pl-4 pr-2 text-left ui-interactive"
        aria-label={item.name}
      >
        <ExerciseThumb name={item.name} size="md" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base font-semibold leading-snug text-text-primary">
            {item.name}
          </span>
          {meta ? (
            <span className="mt-0.5 block truncate text-xs leading-tight text-text-muted">
              {meta}
            </span>
          ) : null}
        </span>
      </Pressable>
      {onEdit && (
        <Pressable
          type="button"
          onClick={() => onEdit(item)}
          aria-label={`Ustawienia: ${item.name}`}
          className="mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-full text-text-muted ui-interactive"
        >
          <SlidersHorizontal size={17} aria-hidden="true" />
        </Pressable>
      )}
    </div>
  );
}
