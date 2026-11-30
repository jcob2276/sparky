import { useEffect, useState } from 'react';
import { EXERCISE_SETTINGS_EVENT, readExerciseSettings, type ExerciseSettings } from '../../../../lib/health/exerciseSettings';
import { syncExerciseSettings } from '../../../../lib/health/exerciseSettingsApi';

/** Ustawienia ćwiczenia z lokalnej kopii, odświeżane po każdym zapisie (także z innego ekranu). */
export function useExerciseSettings(name: string): ExerciseSettings {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const bump = () => setVersion((v) => v + 1);
    window.addEventListener(EXERCISE_SETTINGS_EVENT, bump);
    window.addEventListener('storage', bump);
    return () => {
      window.removeEventListener(EXERCISE_SETTINGS_EVENT, bump);
      window.removeEventListener('storage', bump);
    };
  }, []);
  void version;
  return readExerciseSettings(name);
}

/** Jednorazowe pobranie ustawień z bazy do lokalnej kopii (np. po zalogowaniu na nowym urządzeniu). */
export function useExerciseSettingsSync(userId: string | undefined) {
  useEffect(() => {
    if (!userId) return;
    void syncExerciseSettings(userId).catch(() => {
      // Bez sieci zostaje lokalna kopia.
    });
  }, [userId]);
}
