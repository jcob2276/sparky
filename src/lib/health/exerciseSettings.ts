/**
 * Ustawienia konkretnego ćwiczenia (przerwa, notatka, zamienniki).
 * Źródłem prawdy jest tabela exercise_settings; tu trzymamy lokalną kopię, bo trening czyta ją synchronicznie
 * przy każdej zaliczonej serii i musi działać bez sieci.
 */
import { normalize } from '../../data/exercises';

export interface ExerciseSettings {
  name: string;
  restSeconds: number | null;
  note: string;
  alternatives: string[];
  /** Wpisany ciężar to jedna strona (hantel, ramię maszyny): do tonażu i 1RM liczy się podwójnie. */
  splitLoad: boolean;
  /** Stała waga doliczana do wpisanej (gryf, sanki maszyny); null = brak. */
  baseWeightKg: number | null;
}

export const MAX_ALTERNATIVES = 8;
const REST_MIN_SECONDS = 15;
const REST_MAX_SECONDS = 900;
const STORAGE_KEY = 'sparky_exercise_settings_v1';
export const EXERCISE_SETTINGS_EVENT = 'sparky-exercise-settings-changed';

export const exerciseKey = (name: string) => normalize(name.trim()).replace(/\s+/g, ' ');

const emptySettings = (name: string): ExerciseSettings => ({
  name: name.trim(), restSeconds: null, note: '', alternatives: [], splitLoad: false, baseWeightKg: null,
});

type Mirror = Record<string, ExerciseSettings>;

function readMirror(): Mirror {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');
    return parsed && typeof parsed === 'object' ? (parsed as Mirror) : {};
  } catch {
    return {};
  }
}

function writeMirror(next: Mirror) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // brak miejsca / tryb prywatny: ustawienia i tak są w bazie
  }
  window.dispatchEvent(new CustomEvent(EXERCISE_SETTINGS_EVENT));
}

/** Ustawienia z lokalnej kopii; brak wpisu = puste ustawienia (nic nie nadpisuje zachowania domyślnego). */
export function readExerciseSettings(name: string): ExerciseSettings {
  const stored = readMirror()[exerciseKey(name)];
  // Starsze wpisy w kopii nie mają pól liczenia ciężaru.
  return stored ? { ...emptySettings(name), ...stored } : emptySettings(name);
}

/**
 * Ciężar serii do tonażu i 1RM według ustawień ćwiczenia: wpisany × 2 przy liczeniu jednej strony, plus waga bazowa.
 * Bez ustawień zwraca wpisany ciężar, więc nie zmienia niczego, czego użytkownik nie skonfigurował.
 */
export function configuredLoadKg(name: string, loggedKg: number): number {
  const logged = Math.max(0, Number(loggedKg) || 0);
  const { splitLoad, baseWeightKg } = readExerciseSettings(name);
  const base = baseWeightKg && baseWeightKg > 0 ? baseWeightKg : 0;
  if (logged <= 0 && base <= 0) return 0;
  return logged * (splitLoad ? 2 : 1) + base;
}

export function mirrorSettings(list: ExerciseSettings[]) {
  writeMirror(Object.fromEntries(list.map((item) => [exerciseKey(item.name), item])));
}

export function mirrorOne(settings: ExerciseSettings) {
  writeMirror({ ...readMirror(), [exerciseKey(settings.name)]: settings });
}

/** Przerwa po serii: własna dla ćwiczenia > ustawienie globalne > domyślna wg typu ćwiczenia. */
export function resolveRestSeconds(name: string, globalSeconds: number, fallbackSeconds: number): number {
  const own = readExerciseSettings(name).restSeconds;
  if (own != null && own > 0) return own;
  return globalSeconds > 0 ? globalSeconds : fallbackSeconds;
}

export function clampRest(seconds: number): number {
  return Math.min(REST_MAX_SECONDS, Math.max(REST_MIN_SECONDS, Math.round(seconds / 15) * 15));
}

export function formatRest(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** Dodaje zamiennik bez duplikatów i bez samego siebie, z limitem. */
export function withAlternative(list: string[], self: string, candidate: string): string[] {
  const key = exerciseKey(candidate);
  if (!key || key === exerciseKey(self) || list.some((item) => exerciseKey(item) === key)) return list;
  return [...list, candidate.trim()].slice(0, MAX_ALTERNATIVES);
}

export function withoutAlternative(list: string[], candidate: string): string[] {
  const key = exerciseKey(candidate);
  return list.filter((item) => exerciseKey(item) !== key);
}
