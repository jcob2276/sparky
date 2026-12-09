import { readStoredJson, writeStoredJson } from '../storedJson';
const KEY_PREFIX = 'sparky_shelf_seen_';
const MAX_REMEMBERED = 500;

/** Które pozycje półki już pokazały animację wsunięcia. Tylko wygoda: bez storage po prostu animuje świeże. */
export function loadSeen(userId: string): Set<string> {
  const parsed = readStoredJson(`${KEY_PREFIX}${userId}`);
  return new Set(Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : []);
}

export function markSeen(userId: string, ids: string[]): void {
  if (!ids.length) return;
  // Storage może być zablokowany (tryb prywatny); animacja po prostu pokaże się ponownie.
  writeStoredJson(`${KEY_PREFIX}${userId}`, [...loadSeen(userId), ...ids].slice(-MAX_REMEMBERED));
}
