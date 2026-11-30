import { supabase } from '../supabase';
import {
  exerciseKey,
  mirrorOne,
  mirrorSettings,
  readExerciseSettings,
  withAlternative,
  withoutAlternative,
  type ExerciseSettings,
} from './exerciseSettings';

interface Row {
  exercise_name: string;
  rest_seconds: number | null;
  note: string | null;
  alternatives: string[];
  split_load: boolean;
  base_weight_kg: number | null;
}

const fromRow = (row: Row): ExerciseSettings => ({
  name: row.exercise_name,
  restSeconds: row.rest_seconds,
  note: row.note ?? '',
  alternatives: row.alternatives ?? [],
  splitLoad: Boolean(row.split_load),
  baseWeightKg: row.base_weight_kg != null ? Number(row.base_weight_kg) : null,
});

/** Pobiera wszystkie ustawienia i odświeża lokalną kopię (wywoływane przy wejściu w trening i listę ćwiczeń). */
export async function syncExerciseSettings(userId: string): Promise<ExerciseSettings[]> {
  const { data, error } = await supabase
    .from('exercise_settings')
    .select('exercise_name, rest_seconds, note, alternatives, split_load, base_weight_kg')
    .eq('user_id', userId);
  if (error) throw error;
  const list = (data ?? []).map(fromRow);
  mirrorSettings(list);
  return list;
}

async function upsertRow(userId: string, settings: ExerciseSettings) {
  const { error } = await supabase.from('exercise_settings').upsert({
    user_id: userId,
    exercise_key: exerciseKey(settings.name),
    exercise_name: settings.name.trim(),
    rest_seconds: settings.restSeconds,
    note: settings.note.trim() || null,
    alternatives: settings.alternatives,
    split_load: settings.splitLoad,
    base_weight_kg: settings.baseWeightKg,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}

/**
 * Zapisuje ustawienia ćwiczenia. Zamienniki działają w obie strony: dodanie B do A dopisuje A do B,
 * a usunięcie zdejmuje oba powiązania — dzięki temu zamiana zadziała z każdego z ćwiczeń.
 */
export async function saveExerciseSettings(userId: string, next: ExerciseSettings): Promise<void> {
  const previous = readExerciseSettings(next.name);
  const prevKeys = new Set(previous.alternatives.map(exerciseKey));
  const nextKeys = new Set(next.alternatives.map(exerciseKey));
  const added = next.alternatives.filter((name) => !prevKeys.has(exerciseKey(name)));
  const removed = previous.alternatives.filter((name) => !nextKeys.has(exerciseKey(name)));

  mirrorOne(next);
  const linked = [
    ...added.map((name) => {
      const other = readExerciseSettings(name);
      return { ...other, name: other.name || name, alternatives: withAlternative(other.alternatives, name, next.name) };
    }),
    ...removed.map((name) => {
      const other = readExerciseSettings(name);
      return { ...other, name: other.name || name, alternatives: withoutAlternative(other.alternatives, next.name) };
    }),
  ];
  linked.forEach(mirrorOne);
  await Promise.all([upsertRow(userId, next), ...linked.map((item) => upsertRow(userId, item))]);
}

