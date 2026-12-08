import { describe, expect, it, vi } from 'vitest';

vi.mock('../photosApi', () => ({ signProgressPhotos: vi.fn() }));
vi.mock('../dailyWinTasksApi', () => ({ fetchDailyWinTasks: vi.fn() }));

import { fetchAllPages } from './exportStatsFetch';

describe('fetchAllPages', () => {
  it('czyta kolejne strony aż do niepełnej, zamiast ucinać na 1000 wierszach', async () => {
    const rows = Array.from({ length: 2345 }, (_, i) => i);
    const calls: Array<[number, number]> = [];
    const result = await fetchAllPages((from, to) => {
      calls.push([from, to]);
      return Promise.resolve({ data: rows.slice(from, to + 1), error: null });
    });
    expect(result.data).toHaveLength(2345);
    expect(calls).toEqual([[0, 999], [1000, 1999], [2000, 2999]]);
  });

  it('zwraca błąd strony razem z tym, co już pobrano', async () => {
    const result = await fetchAllPages<number>((from) => Promise.resolve(from === 0
      ? { data: Array(1000).fill(1), error: null }
      : { data: null, error: { message: 'boom' } }));
    expect(result.error?.message).toBe('boom');
    expect(result.data).toHaveLength(1000);
  });
});
