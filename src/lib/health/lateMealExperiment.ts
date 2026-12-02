import { shiftDateStr } from '../date';
import { LATE_MEAL_MINUTE } from './lateMealSleep';

export const EXPERIMENT_DAYS = 14;
const BASELINE_DAYS = 30;
const MIN_TREATMENT_NIGHTS = 7;
const MIN_BASELINE_NIGHTS = 10;

interface Input {
  today: string;
  startDate: string;
  endDate: string;
  /** Minuta doby ostatniego posiłku danego dnia; brak wpisu = nic nie zalogowano. */
  lastMealByDate: Readonly<Record<string, number>>;
  /** Głęboki sen (godziny) z wpisu Oury o danej dacie; noc po dniu D to data D+1. */
  deepSleepByDate: Readonly<Record<string, number>>;
}

export interface LateMealExperimentStatus {
  /** Który dzień eksperymentu trwa (1–14), 0 przed startem. */
  dayNumber: number;
  totalDays: number;
  /** Zakończone dni z wpisami, w których ostatni posiłek był przed 21:00. */
  adherentDays: number;
  /** Zakończone dni z jakimikolwiek wpisami (reszta to „nie wiadomo”). */
  loggedDays: number;
  treatmentNights: number;
  baselineNights: number;
  /** Średni głęboki sen w nocach po dniach bez późnej kolacji (min) i w 30 dniach przed startem. */
  treatmentDeepMin: number | null;
  baselineDeepMin: number | null;
  diffMin: number | null;
  /** Zwykłe wahania głębokiego snu przed startem (min). */
  baselineSpreadMin: number | null;
  /** Różnica większa niż zwykłe wahania sprzed eksperymentu; null, gdy za mało nocy. */
  beyondNoise: boolean | null;
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const sd = (xs: number[]) => {
  const m = mean(xs);
  return Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, xs.length - 1));
};
const deepMinutes = (hours: number | undefined) => (hours != null && Number.isFinite(hours) && hours > 0 ? hours * 60 : null);

/**
 * Prosty eksperyment na sobie: czy bez jedzenia po 21:00 głęboki sen jest dłuższy niż zwykle.
 * Porównuje noce po dniach bez późnej kolacji w trakcie eksperymentu z 30 dniami przed startem.
 * Wynik pojawia się od 7 nocy i 10 nocy bazowych, a „poza szumem” dopiero, gdy różnica przekracza zwykłe wahania.
 */
export function evaluateLateMealExperiment({ today, startDate, endDate, lastMealByDate, deepSleepByDate }: Input): LateMealExperimentStatus {
  const total = EXPERIMENT_DAYS;
  const dayNumber = today < startDate ? 0 : Math.min(total, Math.round((Date.parse(today) - Date.parse(startDate)) / 86_400_000) + 1);
  let adherent = 0;
  let logged = 0;
  const treatment: number[] = [];
  for (let d = startDate; d <= endDate && d < today; d = shiftDateStr(d, 1)) {
    const minute = lastMealByDate[d];
    if (minute == null) continue;
    logged += 1;
    if (minute >= LATE_MEAL_MINUTE) continue;
    adherent += 1;
    const night = deepMinutes(deepSleepByDate[shiftDateStr(d, 1)]);
    if (night != null) treatment.push(night);
  }
  const baseline: number[] = [];
  for (let i = 1; i <= BASELINE_DAYS; i += 1) {
    const night = deepMinutes(deepSleepByDate[shiftDateStr(startDate, -i + 1)]);
    if (night != null) baseline.push(night);
  }
  const enough = treatment.length >= MIN_TREATMENT_NIGHTS && baseline.length >= MIN_BASELINE_NIGHTS;
  const diff = enough ? mean(treatment) - mean(baseline) : null;
  const spread = baseline.length >= MIN_BASELINE_NIGHTS ? sd(baseline) : null;
  return {
    dayNumber,
    totalDays: total,
    adherentDays: adherent,
    loggedDays: logged,
    treatmentNights: treatment.length,
    baselineNights: baseline.length,
    treatmentDeepMin: treatment.length ? Math.round(mean(treatment)) : null,
    baselineDeepMin: baseline.length ? Math.round(mean(baseline)) : null,
    diffMin: diff == null ? null : Math.round(diff),
    baselineSpreadMin: spread == null ? null : Math.round(spread),
    beyondNoise: diff == null || spread == null ? null : Math.abs(diff) > spread,
  };
}
