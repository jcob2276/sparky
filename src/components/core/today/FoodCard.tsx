import { useState } from 'react';
import { Camera } from 'lucide-react';
import { useMealComposer } from '../nutrition/hooks/useMealComposer';
import FoodQuickCapture from '../nutrition/FoodQuickCapture';
import { Pressable } from '../../ui/ControlPrimitives';
import Sheet from '../../ui/Sheet';

/** Jedzenie w skrócie; pełne dodawanie (tekst, zdjęcie, skaner, wyszukiwarka) otwiera się w arkuszu. */
export default function FoodCard({ refreshSignal, onSaved }: { refreshSignal: number; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const meals = useMealComposer(onSaved, refreshSignal);
  const { totals } = meals;
  const macros = [
    { label: 'kcal', value: totals.calories, target: totals.targetKcal, tone: 'day-orange' },
    { label: 'białko', value: totals.protein, target: totals.targetProtein, tone: 'day-green' },
    { label: 'tłuszcz', value: totals.fat, target: totals.targetFat, tone: 'day-yellow' },
    { label: 'węgle', value: totals.carbs, target: totals.targetCarbs, tone: 'day-blue' },
  ];

  return (
    <section id="meal-composer" className="day-card space-y-3">
      <h2 className="day-h2">Jedzenie</h2>
      <div className="day-macros">
        {macros.map((macro) => (
          <div key={macro.label}>
            <p className="ui-num day-h2 leading-tight">{Math.round(macro.value)}</p>
            <p className="day-meta ui-num">{macro.target ? `z ${Math.round(macro.target)} ` : ''}{macro.label}</p>
            <div className={`day-track ${macro.tone}`} role="progressbar" aria-label={macro.label} aria-valuemin={0}
              aria-valuemax={Math.round(macro.target ?? 0)} aria-valuenow={Math.round(Math.min(macro.value, macro.target ?? 0))}>
              <div style={{ width: `${macro.target ? Math.min(100, (macro.value / macro.target) * 100) : 0}%` }} />
            </div>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <Pressable className="day-field day-muted flex-1" onClick={() => setOpen(true)}>Co zjadłeś?</Pressable>
        <Pressable className="day-round" aria-label="Dodaj posiłek ze zdjęcia" onClick={() => setOpen(true)}><Camera size={19} aria-hidden="true" /></Pressable>
      </div>
      <Sheet open={open} onOpenChange={setOpen} title="Posiłek" side="bottom">
        {open && <div className="meal-in-sheet"><FoodQuickCapture refreshSignal={refreshSignal} onSaved={onSaved} /></div>}
      </Sheet>
    </section>
  );
}
