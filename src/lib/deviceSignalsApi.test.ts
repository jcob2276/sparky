import { describe, expect, it, vi } from 'vitest';

const ranges: Array<[number, number]> = [];
const TOTAL = 1957;

vi.mock('./supabase', () => {
  const chain = {
    select: () => chain, eq: () => chain, gte: () => chain, lt: () => chain, order: () => chain,
    range: (from: number, to: number) => {
      ranges.push([from, to]);
      const data = Array.from({ length: Math.max(0, Math.min(to, TOTAL - 1) - from + 1) }, (_, i) => ({ ts: String(from + i), kind: 'k', payload: {} }));
      return Promise.resolve({ data, error: null });
    },
  };
  return { supabase: { from: () => chain } };
});

import { fetchDeviceSignalsForDay } from './deviceSignalsApi';

describe('fetchDeviceSignalsForDay', () => {
  it('czyta cały dzień stronami, a nie pierwsze 1000 zdarzeń', async () => {
    const rows = await fetchDeviceSignalsForDay('u', '2026-11-20');
    expect(rows).toHaveLength(TOTAL);
    expect(ranges).toEqual([[0, 999], [1000, 1999]]);
  });
});
