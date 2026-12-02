import { useState } from 'react';
import { ChevronDown, ChevronUp, Leaf } from 'lucide-react';
import { Pressable } from '../../ui/ControlPrimitives';
import { WEEKLY_PLANT_GOAL } from '../../../lib/health/plantFoods';

/** Licznik różnych roślin w tygodniu. To dolna granica, bo rozpoznajemy je po nazwach wpisów. */
export default function PlantsWeekStrip({ plants }: { plants: string[] }) {
  const [open, setOpen] = useState(false);
  const ratio = Math.min(1, plants.length / WEEKLY_PLANT_GOAL);
  return (
    <div className="space-y-1.5 border-t border-border-custom/40 pt-2.5">
      <Pressable
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={`Rośliny w tygodniu: ${plants.length} z ${WEEKLY_PLANT_GOAL}. ${open ? 'Zwiń' : 'Pokaż listę'}`}
        className="flex w-full items-center gap-2 text-left"
      >
        <Leaf size={13} className="shrink-0 text-success" aria-hidden="true" />
        <span className="text-xs font-semibold text-text-secondary">Rośliny w tym tygodniu</span>
        <span className="ml-auto text-xs font-bold tabular-nums text-text-primary">
          ≥ {plants.length} <span className="font-medium text-text-muted">z {WEEKLY_PLANT_GOAL}</span>
        </span>
        {open ? <ChevronUp size={13} className="text-text-muted" /> : <ChevronDown size={13} className="text-text-muted" />}
      </Pressable>
      <progress value={Math.round(ratio * 100)} max={100} className="h-1.5 w-full accent-primary" aria-hidden="true" />
      {open && (
        <p className="text-2xs leading-snug text-text-muted">
          {plants.length ? plants.join(', ') : 'Jeszcze nic nie rozpoznano.'}
          <span className="block pt-1">Liczę po nazwach wpisów, więc składniki ukryte w potrawie mogą się nie policzyć.</span>
        </p>
      )}
    </div>
  );
}
