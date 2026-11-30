import { Minus, Plus, RotateCcw } from 'lucide-react';
import { Pressable } from '../../../ui/ControlPrimitives';
import { clampRest, formatRest } from '../../../../lib/health/exerciseSettings';

interface Props {
  value: number | null;
  fallback: number;
  onChange: (seconds: number | null) => void;
}

/** Przerwa po serii tego ćwiczenia: krok 15 s, „domyślna” wraca do ustawienia ogólnego. */
export default function ExerciseRestStepper({ value, fallback, onChange }: Props) {
  const current = value ?? fallback;
  const step = (delta: number) => onChange(clampRest(current + delta));
  const button = 'grid h-11 w-11 place-items-center rounded-full bg-surface-2 text-text-primary active:scale-95';
  return (
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-text-primary">{value == null ? 'Domyślna' : 'Własna'}</p>
        <p className="text-2xs text-text-muted">{value == null ? 'jak w ustawieniach' : `zamiast ${formatRest(fallback)}`}</p>
      </div>
      <Pressable aria-label="Krótsza przerwa" onClick={() => step(-15)} className={button}><Minus size={16} /></Pressable>
      <span className="w-14 text-center text-lg font-bold tabular-nums text-text-primary">{formatRest(current)}</span>
      <Pressable aria-label="Dłuższa przerwa" onClick={() => step(15)} className={button}><Plus size={16} /></Pressable>
      {value != null && (
        <Pressable aria-label="Przywróć domyślną przerwę" onClick={() => onChange(null)} className="grid h-11 w-9 place-items-center text-text-muted">
          <RotateCcw size={15} />
        </Pressable>
      )}
    </div>
  );
}
