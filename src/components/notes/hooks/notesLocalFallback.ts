import type { Note } from '../../../lib/notesApi';
import { STORAGE_KEYS } from '../../../lib/constants';
import { readStoredJson } from '../../../lib/storedJson';

export function getNotesStorageKey(userId: string): string {
  return `${STORAGE_KEYS.KEEP_NOTES_LOCAL}_${userId}`;
}

export function readLocalFallback(userId: string): Note[] {
  if (!userId) return [];
  const local = readStoredJson(getNotesStorageKey(userId));
  return Array.isArray(local) ? (local as Note[]) : [];
}
