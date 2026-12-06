import { BANK_CATEGORY_LABELS } from '@vanguard/domain';

/** Polska nazwa kategorii bankowej; brak kategorii = „Do sprawdzenia”. */
export function categoryLabel(key: string | null | undefined): string {
  if (!key) return 'Do sprawdzenia';
  // Własne kategorie użytkownika mają prefiks „custom:”; pokazujemy samą nazwę.
  if (key.startsWith('custom:')) return key.slice('custom:'.length).trim() || key;
  return (BANK_CATEGORY_LABELS as Record<string, string>)[key] ?? key;
}
