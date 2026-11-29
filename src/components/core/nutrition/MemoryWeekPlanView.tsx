import { useState } from 'react';
import { ChevronLeft, ChevronRight, Clock, Utensils } from 'lucide-react';
import { useDishPhoto } from '../../biometrics/nutrition/useMealPhoto';
import type { DayTarget, MemorySlot, PlannedDay, PlannedMemoryMeal } from '@vanguard/domain';
import Button from '../../ui/Button';
import { Pressable } from '../../ui/ControlPrimitives';
import { getTodayWarsaw, shiftDateStr } from '../../../lib/date';
import { formatDecimalPl, pluralPl } from '../../../lib/formatPl';

const SLOT_LABEL: Record<MemorySlot, string> = { breakfast: 'Śniadanie', lunch: 'Obiad', dinner: 'Kolacja', snack: 'Przekąska' };

function dayLabel(offset: number): string {
  if (offset === 0) return 'Dziś';
  if (offset === 1) return 'Jutro';
  return new Intl.DateTimeFormat('pl-PL', { weekday: 'long', day: 'numeric', month: 'short' }).format(new Date(`${shiftDateStr(getTodayWarsaw(), offset)}T12:00:00`));
}

function weekRepeats(plan: PlannedDay[]): { dishes: number; meals: number; repeated: { id: string; name: string; count: number }[] } {
  const counts = new Map<string, { id: string; name: string; count: number }>();
  let meals = 0;
  for (const day of plan) {
    for (const meal of day.meals) {
      meals += 1;
      const row = counts.get(meal.memoryId) ?? { id: meal.memoryId, name: meal.name, count: 0 };
      row.count += 1;
      counts.set(meal.memoryId, row);
    }
  }
  return {
    dishes: counts.size,
    meals,
    repeated: [...counts.values()].filter((row) => row.count > 1).sort((a, b) => b.count - a.count),
  };
}

function repeatLine(repeated: { name: string; count: number }[]): string | null {
  if (repeated.length === 0) return null;
  const top = repeated[0];
  const dishes = `${repeated.length} ${pluralPl(repeated.length, 'danie wraca', 'dania wracają', 'dań wraca')}`;
  const times = `${top.count} ${pluralPl(top.count, 'raz', 'razy', 'razy')}`;
  return `${dishes}. Najczęściej ${top.name}, ${times}.`;
}

function MacroPills({ meal }: { meal: PlannedMemoryMeal }) {
  const pills = [
    { id: 'protein', text: `${formatDecimalPl(meal.protein)} g białka` },
    { id: 'calories', text: `${formatDecimalPl(meal.kcal)} kcal` },
    { id: 'carbs', text: `${formatDecimalPl(meal.carbs)} g węgli` },
    { id: 'fat', text: `${formatDecimalPl(meal.fat)} g tłuszczu` },
  ];
  return (
    <ul className="flex list-none flex-wrap gap-2 p-0">
      {pills.map((pill) => (
        <li key={pill.id} className="meal-macro rounded-full bg-surface-2 px-3 py-1.5 text-xs font-semibold tabular-nums text-text-primary" data-macro={pill.id}>
          <span className={pill.id === 'calories' ? undefined : 'meal-macro-label'}>{pill.text}</span>
        </li>
      ))}
    </ul>
  );
}

function MealPhoto({ meal, ownUrl, framed }: { meal: PlannedMemoryMeal; ownUrl?: string; framed: boolean }) {
  const names = meal.items.map((item) => item.name);
  const generated = useDishPhoto(meal.name, names, !ownUrl);
  const src = ownUrl || generated.photoUrl;
  if (!src) {
    return (
      <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-text-muted" aria-hidden="true">
        <Utensils size={16} />
      </span>
    );
  }
  if (!framed) return <img src={src} alt="" className="size-11 shrink-0 rounded-lg object-cover" />;
  return (
    <figure className="space-y-1">
      <img src={src} alt={meal.name} className="aspect-video w-full rounded-lg object-cover" />
      {!ownUrl && generated.attribution && <figcaption className="text-2xs text-text-muted">{generated.attribution}</figcaption>}
    </figure>
  );
}

function MealDetail({ dayName, meal, ownUrl, prep, prepState, onBack }: { dayName: string; meal: PlannedMemoryMeal; ownUrl?: string; prep?: MealPrep; prepState: PrepState; onBack: () => void }) {
  return (
    <div className="space-y-4">
      <Pressable className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-text-secondary" onClick={onBack}>
        <ChevronLeft size={16} aria-hidden="true" />
        Tydzień
      </Pressable>
      <MealPhoto meal={meal} ownUrl={ownUrl} framed />
      <div className="space-y-2">
        <p className="text-2xs font-semibold uppercase tracking-wide text-text-muted">{dayName} · {SLOT_LABEL[meal.slot]}</p>
        <h2 className="text-xl font-semibold leading-tight text-text-primary">{meal.name}</h2>
        {typeof prep?.prepMinutes === 'number' && <p className="flex items-center gap-1 text-sm text-text-secondary"><Clock size={14} aria-hidden="true" />{prep.prepMinutes} min</p>}
        <MacroPills meal={meal} />
      </div>
      <section className="rounded-lg border border-border-custom">
        <h3 className="border-b border-border-custom px-3 py-2 text-sm font-semibold text-text-primary">Składniki</h3>
        <ul className="list-none p-0">
          {meal.items.map((item) => (
            <li key={`${item.name}-${item.grams}`} className="flex items-baseline justify-between gap-3 border-b border-border-custom px-3 py-2.5 last:border-b-0">
              <span className="text-sm text-text-primary">{item.name}</span>
              <span className="shrink-0 text-sm tabular-nums text-text-secondary">{formatDecimalPl(item.grams, 0)} g</span>
            </li>
          ))}
        </ul>
      </section>
      {prep && (
        <section className="space-y-2">
          <h3 className="text-sm font-semibold text-text-primary">Propozycja przygotowania</h3>
          <ol className="list-decimal space-y-1 pl-5 text-sm text-text-primary">
            {prep.steps.map((step, index) => <li key={`${index}-${step}`}>{step}</li>)}
          </ol>
          <p className="text-xs text-text-muted">To propozycja z Twoich składników, nie zapis spożycia.</p>
        </section>
      )}
      {prepState === 'loading' && !prep && <p role="status" className="text-sm text-text-muted">Układam kroki…</p>}
      {prepState === 'error' && !prep && <p className="text-sm text-text-muted">Nie udało się ułożyć kroków z tych składników.</p>}
      <p className="text-xs text-text-muted">Porcje są przeskalowane z zatwierdzonego posiłku, żeby trafić w dzienny cel.</p>
    </div>
  );
}

function MealRow({ meal, repeats, ownUrl, prep, onOpen }: { meal: PlannedMemoryMeal; repeats: number; ownUrl?: string; prep?: MealPrep; onOpen: () => void }) {
  return (
    <li className="border-b border-border-custom last:border-b-0">
      <Pressable className="flex min-h-11 w-full items-center gap-3 px-3 py-2.5 text-left" onClick={onOpen} aria-label={meal.name}>
        <MealPhoto meal={meal} ownUrl={ownUrl} framed={false} />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="text-2xs font-semibold text-text-muted">{SLOT_LABEL[meal.slot]}</span>
            {repeats > 1 && <span className="text-2xs text-text-muted">×{repeats} w tym tygodniu</span>}
          </span>
          <span className="mt-0.5 block truncate text-sm font-semibold text-text-primary">{meal.name}</span>
          <span className="mt-0.5 block text-xs tabular-nums text-text-secondary">
            {formatDecimalPl(meal.protein)} g białka · {formatDecimalPl(meal.kcal)} kcal{typeof prep?.prepMinutes === 'number' ? ` · ${prep.prepMinutes} min` : ''}
          </span>
        </span>
        <ChevronRight size={16} className="shrink-0 text-text-muted" aria-hidden="true" />
      </Pressable>
    </li>
  );
}

interface MealPrep { prepMinutes?: number | null; steps: string[] }
type PrepState = 'idle' | 'loading' | 'error' | 'ready';

interface Props {
  target: DayTarget;
  plan: PlannedDay[];
  loading: boolean;
  ownPhotoByMealId?: Record<string, string>;
  prepByMealId?: Record<string, MealPrep>;
  prepState?: PrepState;
  onReshuffle: () => void;
  onAiPlan: () => void;
}

export default function MemoryWeekPlanView({ target, plan, loading, ownPhotoByMealId = {}, prepByMealId = {}, prepState = 'idle', onReshuffle, onAiPlan }: Props) {
  const [open, setOpen] = useState<{ offset: number; slot: MemorySlot } | null>(null);
  const stats = weekRepeats(plan);
  const selected = open == null ? null : plan[open.offset]?.meals.find((meal) => meal.slot === open.slot) ?? null;
  const note = repeatLine(stats.repeated);
  const repeatCount = new Map(stats.repeated.map((row) => [row.id, row.count]));

  if (selected && open) {
    return <MealDetail dayName={dayLabel(open.offset)} meal={selected} ownUrl={ownPhotoByMealId[selected.memoryId]} prep={prepByMealId[selected.memoryId]} prepState={prepState} onBack={() => setOpen(null)} />;
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-text-secondary">{formatDecimalPl(target.protein, 0)} g białka · {formatDecimalPl(target.kcal, 0)} kcal dziennie</p>
      {loading && <p role="status" className="text-xs text-text-muted">Wczytuję Twoje posiłki…</p>}
      {!loading && plan.length === 0 && <p className="text-sm text-text-muted">Za mało zatwierdzonych posiłków, żeby ułożyć plan. Zapisuj posiłki z pewnymi makrami, a pojawią się tutaj.</p>}
      {plan.length > 0 && (
        <section className="rounded-lg border border-border-custom px-3 py-3">
          <div className="flex gap-6">
            <p><span className="block text-2xl font-semibold tabular-nums text-text-primary">{stats.dishes}</span><span className="text-xs text-text-muted">{pluralPl(stats.dishes, 'danie', 'dania', 'dań')}</span></p>
            <p><span className="block text-2xl font-semibold tabular-nums text-text-primary">{stats.meals}</span><span className="text-xs text-text-muted">{pluralPl(stats.meals, 'posiłek', 'posiłki', 'posiłków')}</span></p>
          </div>
          {note && <p className="mt-2 text-xs text-text-secondary">{note}</p>}
        </section>
      )}
      <ul className="list-none space-y-3 p-0">
        {plan.map((day, offset) => (
          <li key={offset} className="overflow-hidden rounded-lg border border-border-custom">
            <div className="flex items-baseline justify-between gap-3 border-b border-border-custom px-3 py-2.5">
              <p className="text-sm font-semibold capitalize text-text-primary">{dayLabel(offset)}</p>
              <p className="text-xs tabular-nums text-text-secondary">{formatDecimalPl(day.protein)} g białka · {formatDecimalPl(day.kcal)} kcal</p>
            </div>
            <ul className="list-none p-0">
              {day.meals.map((meal) => (
                <MealRow key={meal.slot} meal={meal} repeats={repeatCount.get(meal.memoryId) ?? 1} ownUrl={ownPhotoByMealId[meal.memoryId]} prep={prepByMealId[meal.memoryId]} onOpen={() => setOpen({ offset, slot: meal.slot })} />
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <Button size="sm" variant="tonal" onClick={onReshuffle}>Przelosuj</Button>
        <Button size="sm" variant="ghost" onClick={onAiPlan}>Nowe propozycje z AI</Button>
      </div>
    </div>
  );
}
