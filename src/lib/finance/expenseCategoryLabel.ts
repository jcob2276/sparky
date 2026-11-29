import { BANK_CATEGORY_LABELS } from '@vanguard/domain';

/** Polska nazwa kategorii bankowej; brak kategorii = „Do sprawdzenia”. */
export function categoryLabel(key: string | null | undefined): string {
  if (!key) return 'Do sprawdzenia';
  return (BANK_CATEGORY_LABELS as Record<string, string>)[key] ?? key;
}
