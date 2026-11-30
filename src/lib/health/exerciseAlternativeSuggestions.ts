import { EXERCISES, tagsForExercise } from '../../data/exercises';
import { exerciseKey } from './exerciseSettings';
import { stickMotionForExercise } from './exerciseStickMap';

const SKIP_TAGS = new Set(['wellness', 'plyo']);

/**
 * Podpowiedzi zamienników: ten sam wzorzec ruchu i ta sama główna partia z Twojej listy ćwiczeń.
 * Tylko propozycje do jednego stuknięcia — nic nie zapisuje się samo.
 */
export function suggestAlternatives(name: string, taken: readonly string[], limit = 4): string[] {
  const selfKey = exerciseKey(name);
  const takenKeys = new Set([selfKey, ...taken.map(exerciseKey)]);
  const motion = stickMotionForExercise(name);
  const tags = tagsForExercise(name);
  const primary = tags[0];
  if (!primary && !motion) return [];
  return EXERCISES
    .filter((e) => !takenKeys.has(exerciseKey(e.name)) && !e.tags.some((t) => SKIP_TAGS.has(t)))
    .map((e) => {
      const sameMotion = motion != null && stickMotionForExercise(e.name) === motion;
      const samePrimary = primary != null && e.tags[0] === primary;
      const shared = e.tags.filter((t) => tags.includes(t)).length;
      return { name: e.name, score: (sameMotion ? 3 : 0) + (samePrimary ? 2 : 0) + shared };
    })
    .filter((c) => c.score >= 4)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((c) => c.name);
}
