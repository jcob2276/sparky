import type { ImpactFactor } from '@vanguard/domain';

/** Czynniki, na które mamy wpływ: czy „więcej” z zasady szkodzi (-1), czy pomaga (1). */
const LEVERS: Record<string, { title: string; direction: 1 | -1 }> = {
  caffeine_mg: { title: 'Mniej kofeiny', direction: -1 },
  caffeine_late_mg: { title: 'Bez kofeiny po 15:00', direction: -1 },
  last_coffee_hour: { title: 'Ostatnia kawa wcześniej', direction: -1 },
  alcohol_units: { title: 'Mniej alkoholu', direction: -1 },
  calories_late: { title: 'Mniej jedzenia po 20:00', direction: -1 },
  last_meal_hour: { title: 'Ostatni posiłek wcześniej', direction: -1 },
  dinner_hour: { title: 'Wcześniejsza kolacja', direction: -1 },
  dinner_to_bed_gap_h: { title: 'Dłuższa przerwa między kolacją a snem', direction: 1 },
  bedtime_hour: { title: 'Wcześniej do łóżka', direction: -1 },
  screen_time_min: { title: 'Mniej ekranu', direction: -1 },
  night_screen_min: { title: 'Mniej ekranu po 22:00', direction: -1 },
  steps: { title: 'Więcej kroków', direction: 1 },
  food_quality: { title: 'Lepsze jedzenie', direction: 1 },
  sauna_min: { title: 'Więcej sauny', direction: 1 },
  creatine_taken: { title: 'Kreatyna', direction: 1 },
};

/** Wyniki: czy wyższa wartość jest lepsza (1), czy gorsza (-1). Pozostałych nie oceniamy. */
const OUTCOMES: Record<string, 1 | -1> = {
  sleep_h: 1, sleep_score: 1, sleep_efficiency: 1, deep_sleep_h: 1, rem_sleep_h: 1,
  sleep_hrv: 1, hrv: 1, readiness: 1, recovery: 1,
  plan_done_pct: 1, execution_score: 1, day_score: 1, mood_score: 1,
  sleep_lowest_hr: -1, rhr: -1, friction_count: -1, phone_sleep_min: -1, dopamine_load_index: -1,
};

const MAX_LEVERS = 4;
const MAX_EFFECTS = 3;

interface LeverEffect {
  id: string;
  label: string;
  change: string;
  nextDay: boolean;
}

export interface Lever {
  key: string;
  title: string;
  effects: LeverEffect[];
  days: number;
  certain: boolean;
}

/** Godzina zaśnięcia liczona 0–23 zawija się o północy — dopóki tak jest, wynik nic nie znaczy. */
function isWrappedBedtime(item: ImpactFactor): boolean {
  return item.x_metric === 'bedtime_hour' && item.scatter.some((point) => point.x < 12);
}

/**
 * Składa zależności w kilka rzeczy do zrobienia: jedna karta na czynnik, z jego skutkami.
 * `odd` to czynniki, których wynik przeczy zdrowemu rozsądkowi — raczej przypadek niż rada.
 * Oczekuje listy posortowanej od najważniejszej (tak zwraca ją classifyImpactFactors).
 */
export function buildLevers(items: ImpactFactor[]): { levers: Lever[]; odd: string[] } {
  const levers = new Map<string, Lever>();
  const odd = new Set<string>();
  // `hrv` i `sleep_hrv` to ta sama liczba z Oury — na karcie raz.
  const shown = new Set<string>();
  for (const item of items) {
    const lever = LEVERS[item.x_metric];
    const outcome = OUTCOMES[item.y_metric];
    if (!lever || !outcome || isWrappedBedtime(item)) continue;
    if (Math.sign(item.r) * outcome !== lever.direction) {
      odd.add(`${item.x_label}: ${item.y_label}`);
      continue;
    }
    const entry = levers.get(item.x_metric) ?? { key: item.x_metric, title: lever.title, effects: [], days: item.n, certain: false };
    const outcomeKey = `${item.x_metric}:${item.y_metric.replace('sleep_hrv', 'hrv')}`;
    if (entry.effects.length < MAX_EFFECTS && !shown.has(outcomeKey)) {
      shown.add(outcomeKey);
      const size = item.natural_effect.split(' (')[0].replace(/^[+-]/, '');
      entry.effects.push({ id: item.id, label: item.y_label.replace(/ \(.*\)$/, ''), change: `${outcome > 0 ? '+' : '−'}${size}`, nextDay: item.lag_days === 1 });
    }
    entry.certain ||= item.evidence_level === 'confirmed';
    levers.set(item.x_metric, entry);
  }
  return { levers: [...levers.values()].slice(0, MAX_LEVERS), odd: [...odd] };
}
