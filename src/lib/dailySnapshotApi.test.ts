import { describe, expect, it, vi } from 'vitest';

const recRow = vi.hoisted(() => ({ current: null as Record<string, unknown> | null }));

vi.mock('./supabase', () => {
  const single = () => ({
    select: () => single(), eq: () => single(), in: () => single(), order: () => single(), limit: () => single(),
    maybeSingle: () => Promise.resolve({ data: recRow.current, error: null }),
  });
  const history = {
    select: () => history, eq: () => history, gte: () => history,
    order: () => Promise.resolve({ data: [{ date: '2026-12-07', day_score: 7 }], error: null }),
  };
  let call = 0;
  return { supabase: { from: () => (call++ % 2 === 0 ? single() : history) } };
});

import { fetchDailySnapshot, formatEveningExtraction } from './dailySnapshotApi';

describe('fetchDailySnapshot', () => {
  it('nie potrzebuje planu dnia, a wczorajsza ocena nie udaje dzisiejszej', async () => {
    recRow.current = { date: '2026-12-07', day_score: 7, evening_extraction: 'kronika' };
    const data = await fetchDailySnapshot('u', '2026-12-08');
    expect(data.date).toBe('2026-12-07');
    expect(data.dayScore).toBeNull();
    expect(data.eveningExtraction).toBe('kronika');
    expect(data.weekDays.find((d) => d.date === '2026-12-07')?.scored).toBe(true);
  });

  it('dzisiejsza ocena wraca jako dayScore', async () => {
    recRow.current = { date: '2026-12-08', day_score: 6, evening_extraction: null };
    const data = await fetchDailySnapshot('u', '2026-12-08');
    expect(data.dayScore).toBe(6);
  });
});

describe('formatEveningExtraction', () => {
  it('składa refleksję z Telegrama w linie, a tekst zostawia', () => {
    expect(formatEveningExtraction({ went_well: ['trening'], went_wrong: [], tensions: ['sen', ''], day_score: 7 }))
      .toBe('Dobre ruchy: trening\nNapięcia: sen');
    expect(formatEveningExtraction('  kronika  ')).toBe('kronika');
    expect(formatEveningExtraction({ went_well: [] })).toBeNull();
    expect(formatEveningExtraction(null)).toBeNull();
  });
});
