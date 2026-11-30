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
  | 'dip'
  | 'dbBench'
  | 'fly'
  | 'pushdown'
  | 'overheadExt'
  | 'reverseFly'
  | 'latPulldown'
  | 'pallof'
  | 'legCurl'
  | 'legExt'
  | 'calf'
  | 'lunge'
  | 'plank'
  | 'crunch'
  | 'abWheel'
  | 'legRaise'
  | 'handstand'
  | 'deadBug'
  | 'russianTwist';

const BY_NAME: Record<string, StickMotion> = {
  'martwy ciag': 'deadlift',
  'martwy ciag rumunski': 'deadlift',
  'przysiad ze sztanga': 'squat',
  'sumo przysiad': 'squat',
  'przysiad z wyskokiem': 'squat',
  'wykroki (miejsce/bulgar)': 'lunge',
  'wyciskanie plaskie': 'bench',
  'wyciskanie hantli na lawce': 'dbBench',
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
  'lat pulldown': 'latPulldown',
  pompki: 'pushup',
  'hip thrust': 'hipthrust',
  dipy: 'dip',
  rozpietki: 'fly',
  'odwrotne rozpietki': 'reverseFly',
  'pushdown na lince': 'pushdown',
  'prostowanie lokci (wyciag)': 'pushdown',
  'overh. triceps ext. (linka)': 'overheadExt',
  'leg curl': 'legCurl',
  'wspiecia na lydki': 'calf',
  'stanie na rekach': 'handstand',
  'ab wheel rollout': 'abWheel',
  'leg raise na drazku': 'legRaise',
  'cable crunch': 'crunch',
  plank: 'plank',
  'dead bug': 'deadBug',
  'russian twist': 'russianTwist',
  'pallof press': 'pallof',
};

/**
 * Katalog OpenGym ma angielskie nazwy: wzorzec po słowach kluczowych. Kolejność ma znaczenie (szczegółowe przed ogólnymi).
 * Bez dopasowania lepiej zostawić zdjęcie niż pokazać mylącą figurkę.
 */
/** Ruchy, których żadna figurka nie oddaje (wyglądałyby jak inne ćwiczenie). */
const NO_FIGURE = /upright|shrug|good morning|clean|snatch|jerk|stretch|smr|foam|wrist|inverted|suspended/;

const BY_KEYWORD: [RegExp, StickMotion][] = [
  [/leg curl|hamstring curl/, 'legCurl'],
  [/leg extension/, 'legExt'],
  [/calf raise|calf press/, 'calf'],
  [/lunge|split squat|step[- ]up/, 'lunge'],
  [/hip thrust|glute bridge|butt lift/, 'hipthrust'],
  [/romanian deadlift|stiff[- ]legged|deadlift/, 'deadlift'],
  [/squat/, 'squat'],
  [/reverse fl(y|ye)|rear delt/, 'reverseFly'],
  [/\bfl(y|ye)s?\b|pec deck|crossover/, 'fly'],
  [/dumbbell (bench|incline bench|decline bench) press|dumbbell (incline|decline) press|dumbbell bench/, 'dbBench'],
  [/bench press|floor press/, 'bench'],
  [/pushdown|push-down/, 'pushdown'],
  [/overhead (triceps|extension)|triceps extension|skull ?crusher|french press/, 'overheadExt'],
  [/pulldown|pull-down/, 'latPulldown'],
  [/pull-?up|chin-?up/, 'pullup'],
  [/push-?up/, 'pushup'],
  [/\bdips?\b/, 'dip'],
  [/\brow\b|rowing/, 'row'],
  [/lateral raise|side raise/, 'lateral'],
  [/curl/, 'curl'],
  [/shoulder press|military press|overhead press|arnold press|push press|standing (dumbbell |barbell )?press/, 'ohp'],
  [/plank/, 'plank'],
  [/rollout|ab roller|ab wheel/, 'abWheel'],
  [/leg raise|knee raise/, 'legRaise'],
  [/crunch|sit-?up/, 'crunch'],
  [/russian twist/, 'russianTwist'],
  [/dead bug/, 'deadBug'],
  [/pallof/, 'pallof'],
  [/handstand/, 'handstand'],
];

/** Zwraca wzorzec animacji albo null (wtedy zostaje zdjęcie / ikona). */
export function stickMotionForExercise(name: string): StickMotion | null {
  const key = normalize(name.trim());
  if (!key) return null;
  const exact = BY_NAME[key];
  if (exact) return exact;
  const lower = name.toLowerCase();
  if (NO_FIGURE.test(lower)) return null;
  return BY_KEYWORD.find(([pattern]) => pattern.test(lower))?.[1] ?? null;
}
