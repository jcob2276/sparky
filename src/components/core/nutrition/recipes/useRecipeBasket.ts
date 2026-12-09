import { useCallback, useState } from 'react';
import { readStoredJson, writeStoredJson } from '../../../../lib/storedJson';

const STORAGE_KEY = 'sparky.recipes.basket';

interface BasketState {
  ids: string[];
  checked: string[];
}

function read(): BasketState {
  const parsed = readStoredJson(STORAGE_KEY);
  const { ids, checked } = (parsed && typeof parsed === 'object' ? parsed : {}) as Partial<BasketState>;
  return {
    ids: Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : [],
    checked: Array.isArray(checked) ? checked.filter((key) => typeof key === 'string') : [],
  };
}

function write(state: BasketState) {
  writeStoredJson(STORAGE_KEY, state);
}

/** Wybrane przepisy i odhaczone pozycje listy zakupów; pamiętane na tym urządzeniu. */
export function useRecipeBasket() {
  const [state, setState] = useState<BasketState>(read);

  const update = useCallback((change: (current: BasketState) => BasketState) => {
    setState((current) => {
      const next = change(current);
      write(next);
      return next;
    });
  }, []);

  const toggleRecipe = useCallback((id: string) => update((current) => ({
    ...current,
    ids: current.ids.includes(id) ? current.ids.filter((item) => item !== id) : [...current.ids, id],
  })), [update]);

  const toggleChecked = useCallback((key: string) => update((current) => ({
    ...current,
    checked: current.checked.includes(key) ? current.checked.filter((item) => item !== key) : [...current.checked, key],
  })), [update]);

  const clear = useCallback(() => update(() => ({ ids: [], checked: [] })), [update]);

  return { ids: state.ids, checked: state.checked, toggleRecipe, toggleChecked, clear };
}
