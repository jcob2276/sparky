import { Pressable } from '../../ui/ControlPrimitives';
import type { NutritionDayCompleteness } from '../../../lib/health/nutritionTracker';

interface Props {
  status: NutritionDayCompleteness;
  saving: boolean;
  onChange: (next: NutritionDayCompleteness) => void;
}

const OPTIONS: Array<{ value: NutritionDayCompleteness; label: string }> = [
  { value: 'complete', label: 'Pełny' },
  { value: 'partial', label: 'Niepełny' },
];

/**
 * Twoja decyzja, czy dziennik tego dnia zawiera wszystko, co zjadłeś. Zasila bilans tygodnia (dni niepełne nie liczą się
 * jako „zostało do zjedzenia”) i kalibrację energii. Stuknięcie wybranej opcji cofa decyzję do „nie wiadomo”.
 */
export default function DayCompletenessChips({ status, saving, onChange }: Props) {
  return (
    <div className="flex items-center gap-2" role="group" aria-label="Kompletność dziennika tego dnia">
      <span className="text-xs font-semibold text-text-secondary">Dziennik tego dnia</span>
      <div className="ml-auto flex gap-1.5">
        {OPTIONS.map((option) => {
          const active = status === option.value;
          return (
            <Pressable
              key={option.value}
              onClick={() => onChange(active ? 'unknown' : option.value)}
              disabled={saving}
              aria-pressed={active}
              className={`min-h-9 rounded-full border px-3 text-xs font-semibold ${
                active ? 'border-primary/50 bg-primary/10 text-primary' : 'border-border-custom text-text-muted'
              }`}
            >
              {option.label}
            </Pressable>
          );
        })}
      </div>
    </div>
  );
}
