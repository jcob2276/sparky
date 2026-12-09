import { readStoredJson, writeStoredJson } from '../storedJson';
type EntryKind = 'expense' | 'income';

export interface QuickEntryMemory {
  category: string;
  accountId: string;
}

const key = (kind: EntryKind) => `sparky_finance_quick_${kind}`;

/** Ostatnia kategoria i konto na rodzaj wpisu, żeby kolejny wpis był jednym tapnięciem mniej. */
export function loadQuickEntryMemory(kind: EntryKind): QuickEntryMemory | null {
  const value = readStoredJson(key(kind)) as Partial<QuickEntryMemory> | null;
  return typeof value?.category === 'string' && typeof value.accountId === 'string'
    ? { category: value.category, accountId: value.accountId }
    : null;
}

export function saveQuickEntryMemory(kind: EntryKind, memory: QuickEntryMemory): void {
  writeStoredJson(key(kind), memory);
}
