
export interface TrainingConstraints {
  revision: number;
  availability: Array<{ day: number; minutes: number }>;
  equipment: string[];
  limitations: string[];
  avoidExercises?: string[];
  painReported?: boolean;
}

export function validateTrainingConstraints(input: TrainingConstraints): string[] {
  const errors: string[] = [];
  if (!input.availability.length) errors.push('Wybierz co najmniej jeden dostępny dzień.');
  const days = new Set<number>();
  for (const slot of input.availability) {
    if (!Number.isInteger(slot.day) || slot.day < 1 || slot.day > 7 || days.has(slot.day)) errors.push('Dni tygodnia muszą być unikalne, od 1 do 7.');
    if (!Number.isFinite(slot.minutes) || slot.minutes < 10 || slot.minutes > 240) errors.push('Czas sesji: od 10 do 240 minut.');
    days.add(slot.day);
  }
  if (input.equipment.some(item => !item.trim()) || input.equipment.length > 30) errors.push('Sprawdź listę sprzętu.');
  if (input.limitations.some(item => !item.trim()) || input.limitations.length > 20) errors.push('Sprawdź ograniczenia.');
  return [...new Set(errors)];
}
