import { Minus, Plus } from 'lucide-react';
import { Pressable } from '../../../ui/ControlPrimitives';
import { Switch } from '../../../ui/Switch';

interface Props {
  splitLoad: boolean;
  baseWeightKg: number | null;
  onChange: (patch: { splitLoad?: boolean; baseWeightKg?: number | null }) => void;
}

const STEP = 2.5;
const MAX_BASE = 300;
const fmt = (kg: number) => String(kg).replace('.', ',');

/** Jak liczyć ciężar tego ćwiczenia do tonażu i 1RM; wpisywanie serii zostaje bez zmian. */
export default function ExerciseLoadSettings({ splitLoad, baseWeightKg, onChange }: Props) {
  const base = baseWeightKg ?? 0;
  const setBase = (kg: number) => onChange({ baseWeightKg: kg > 0 ? Math.min(MAX_BASE, kg) : null });
  const button = 'grid h-10 w-10 place-items-center rounded-full bg-surface-2 text-text-primary active:scale-95';
  const example = 20 * (splitLoad ? 2 : 1) + base;
  return (
    <div className="space-y-3">
      <div>
        <Switch
          label="Wpisuję ciężar jednej strony"
          checked={splitLoad}
          onChange={(event) => onChange({ splitLoad: event.target.checked })}
          className="font-semibold text-text-primary"
        />
        <p className="text-2xs text-text-muted">Hantle i maszyny jednostronne: liczy się × 2.</p>
      </div>
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-text-primary">Waga bazowa</p>
          <p className="text-2xs text-text-muted">Gryf lub sanki maszyny, gdy wpisujesz same talerze.</p>
        </div>
        <Pressable aria-label="Mniejsza waga bazowa" onClick={() => setBase(base - STEP)} className={button}><Minus size={15} /></Pressable>
        <span className="w-16 text-center text-base font-bold tabular-nums text-text-primary">{fmt(base)} kg</span>
        <Pressable aria-label="Większa waga bazowa" onClick={() => setBase(base + STEP)} className={button}><Plus size={15} /></Pressable>
      </div>
      {(splitLoad || base > 0) && (
        <p className="rounded-xl bg-primary/10 px-3 py-2 text-xs text-text-primary">
          Wpisane 20 kg liczy się jako <strong>{fmt(example)} kg</strong> w tonażu i 1RM.
        </p>
      )}
    </div>
  );
}
