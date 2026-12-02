import { shiftDateStr } from '../date';

export const LATE_MEAL_MINUTE = 21 * 60;
const MIN_NIGHTS_PER_GROUP = 5;

export interface MealDay {
  /** Dzień jedzenia (YYYY-MM-DD, Warszawa). */
  date: string;
  /** Minuta doby ostatniego posiłku (0–1439). */
  lastMealMinute: number;
}

export interface LateMealSleepResult {
  lateNights: number;
  earlyNights: number;
  /** Średni głęboki sen po późnej kolacji i po wcześniejszej (min). */
  lateDeepMin: number;
  earlyDeepMin: number;
  /** earlyDeepMin − lateDeepMin: dodatnia = po późnej kolacji głębokiego snu jest mniej. */
  diffMin: number;
  /** Zwykłe wahania głębokiego snu z nocy na noc (odchylenie standardowe, min). */
  spreadMin: number;
  /** Różnica większa niż własne wahania z nocy na noc. */
  beyondNoise: boolean;
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const sd = (xs: number[]) => {
  const m = mean(xs);
  return Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, xs.length - 1));
};

/**
 * Czy po późnej kolacji (po 21:00) głęboki sen jest krótszy. Noc po dniu D to wpis Oury z datą D+1.
 * Zwraca null, dopóki w którejś grupie jest mniej niż 5 nocy. Wynik jest „poza szumem” dopiero wtedy,
 * gdy różnica jest większa niż Twoje zwykłe wahania głębokiego snu z nocy na noc.
 */
export function analyzeLateMealSleep(days: readonly MealDay[], deepSleepByDate: Readonly<Record<string, number>>): LateMealSleepResult | null {
  const late: number[] = [];
  const early: number[] = [];
  for (const day of days) {
    const deep = deepSleepByDate[shiftDateStr(day.date, 1)];
    if (deep == null || !Number.isFinite(deep) || deep <= 0) continue;
    (day.lastMealMinute >= LATE_MEAL_MINUTE ? late : early).push(deep * 60);
  }
  if (late.length < MIN_NIGHTS_PER_GROUP || early.length < MIN_NIGHTS_PER_GROUP) return null;
  const lateDeepMin = mean(late);
  const earlyDeepMin = mean(early);
  const spreadMin = sd([...late, ...early]);
  const diffMin = earlyDeepMin - lateDeepMin;
  return {
    lateNights: late.length,
    earlyNights: early.length,
    lateDeepMin: Math.round(lateDeepMin),
    earlyDeepMin: Math.round(earlyDeepMin),
    diffMin: Math.round(diffMin),
    spreadMin: Math.round(spreadMin),
    beyondNoise: Math.abs(diffMin) > spreadMin,
  };
}
