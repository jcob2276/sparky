import { useCallback, useState } from 'react';
import { readStoredJson, writeStoredJson } from '../../../../lib/storedJson';

const STORAGE_KEY = 'sparky.recipes.favorites';

function read(): string[] {
  const parsed = readStoredJson(STORAGE_KEY);
  return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
}

function write(ids: string[]) {
  writeStoredJson(STORAGE_KEY, ids);
}

/** Ulubione przepisy; pamiętane na tym urządzeniu. */
export function useRecipeFavorites() {
  const [ids, setIds] = useState<string[]>(read);

  const toggle = useCallback((id: string) => setIds((current) => {
    const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
    write(next);
    return next;
  }), []);

  return { ids, toggle };
}
