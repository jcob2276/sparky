/**
 * @file exerciseStickMap.ts
 * @role Mapuje nazwy ćwiczeń z dziennika na lekkie animacje stickmana (SVG+CSS).
 */
import { normalize } from '../../data/exercises';

/** Wspólne wzorce ruchu — jeden plik CSS na kilka ćwiczeń. */
export type StickMotion =
  | 'deadlift'
  | 'squat'
  | 'bench'
  | 'ohp'
  | 'row'
  | 'curl'
  | 'lateral'
  | 'pullup'
  | 'pushup'
  | 'hipthrust'
  | 'dip';

const BY_NAME: Record<string, StickMotion> = {
  'martwy ciag': 'deadlift',
  'martwy ciag rumunski': 'deadlift',
  'przysiad ze sztanga': 'squat',
  'sumo przysiad': 'squat',
  'przysiad z wyskokiem': 'squat',
  'wykroki (miejsce/bulgar)': 'squat',
  'wyciskanie plaskie': 'bench',
  'wyciskanie hantli na lawce': 'bench',
  'wyciskanie skosne': 'bench',
  'ohp sztanga': 'ohp',
  'wioslowanie sztanga': 'row',
  'wioslowanie jedna reka': 'row',
  'uginanie z hantlami': 'curl',
  'uginanie hantli (lawka skosna)': 'curl',
  'uginanie sztangi stojac': 'curl',
  'wznosy bokiem': 'lateral',
  'wznosy bokiem dropset': 'lateral',
  'leaning cable lateral raise': 'lateral',
  'podciaganie nachwytem': 'pullup',
  'podciaganie podchwytem': 'pullup',
  'lat pulldown': 'pullup',
  pompki: 'pushup',
  'hip thrust': 'hipthrust',
  dipy: 'dip',
  rozpietki: 'lateral',
  'odwrotne rozpietki': 'lateral',
  'pushdown na lince': 'curl',
  'overh. triceps ext. (linka)': 'ohp',
  'prostowanie lokci (wyciag)': 'curl',
  'leg curl': 'hipthrust',
  'wspiecia na lydki': 'squat',
  'stanie na rekach': 'ohp',
  'ab wheel rollout': 'pushup',
  'leg raise na drazku': 'pullup',
  'cable crunch': 'deadlift',
  plank: 'pushup',
};

/** Zwraca wzorzec animacji albo null (wtedy zostaje zdjęcie / ikona). */
export function stickMotionForExercise(name: string): StickMotion | null {
  const key = normalize(name.trim());
  if (!key) return null;
  return BY_NAME[key] ?? null;
}
