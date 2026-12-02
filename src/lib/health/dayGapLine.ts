import type { NutrientCoverage } from './nutrientCoverage';

/** Cel błonnika wg zaleceń IOM: 14 g na każde 1000 kcal. */
export function fiberTargetFor(targetKcal: number | null): number | null {
  if (targetKcal == null || targetKcal <= 0) return null;
  return Math.round((targetKcal / 1000) * 14);
}

export function proteinPerKg(proteinG: number, weightKg: number | null): number | null {
  if (!weightKg || weightKg < 20 || weightKg > 400 || proteinG <= 0) return null;
  return Math.round((proteinG / weightKg) * 10) / 10;
}

interface GapInput {
  hasEntries: boolean;
  proteinG: number;
  proteinTarget: number | null;
  fiber: NutrientCoverage;
  fiberTarget: number | null;
}

const g = (value: number) => String(Math.round(value));

/**
 * Jedna linia statusu dnia: nazywa to z białka i błonnika, co jest najdalej od celu (wg odsetka celu).
 * Bez oceny i punktów. Gdy część pozycji nie ma błonnika, mówi „znane”, zamiast udawać pełną sumę.
 * Brak wpisów albo brak celu = brak linii: nic nie zapisanego to nie zero.
 */
export function dayGapLine({ hasEntries, proteinG, proteinTarget, fiber, fiberTarget }: GapInput): string | null {
  if (!hasEntries) return null;
  const candidates: Array<{ name: string; value: number; target: number; complete: boolean }> = [];
  if (proteinTarget && proteinTarget > 0) candidates.push({ name: 'Białko', value: proteinG, target: proteinTarget, complete: true });
  if (fiberTarget && fiberTarget > 0 && fiber.known > 0) {
    candidates.push({ name: 'Błonnik', value: fiber.total, target: fiberTarget, complete: fiber.known >= fiber.items });
  }
  if (!candidates.length) return null;
  const behind = candidates.filter((c) => Math.round(c.target - c.value) > 0);
  if (!behind.length) return candidates.length === 2 ? 'Białko i błonnik osiągnięte.' : `${candidates[0].name} osiągnięte.`;
  const furthest = behind.reduce((a, b) => (a.value / a.target <= b.value / b.target ? a : b));
  const amount = `${g(furthest.value)} z ${g(furthest.target)} g`;
  const figure = furthest.complete ? amount : `znane ${amount}`;
  return behind.length === 2 ? `${furthest.name} najdalej od celu: ${figure}.` : `${furthest.name}: ${figure}.`;
}
