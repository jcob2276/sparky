import { describe, expect, it, vi } from 'vitest';

vi.mock('../supabase', () => ({ supabase: {} }));
vi.mock('../dailyWinTasksApi', () => ({ fetchDailyWinTasks: vi.fn() }));

import { buildMonthStats, type MonthRows } from './reviewMonthContext.data';

const START = '2026-11-08';

const rows = (over: Partial<Record<keyof MonthRows, unknown[]>>): MonthRows =>
  ({ wins: [], scores: [], sleep: [], phone: [], nutrition: [], workouts: [], habits: [], bank: [], cash: [], ...over }) as unknown as MonthRows;

describe('buildMonthStats', () => {
  it('daje 28 dni i 4 tygodnie, a dane sprzed miesiąca liczy tylko do porównania', () => {
    const stats = buildMonthStats(
      START,
      rows({
        scores: [
          { date: '2026-11-01', day_score: 4 }, // poprzednie 28 dni
          { date: '2026-11-08', day_score: 8 }, // tydzień 1
          { date: '2026-11-30', day_score: 6 }, // tydzień 4
          { date: '2026-12-06', day_score: 9 }, // już po miesiącu
        ],
        workouts: [
          { date: '2026-11-09', workout_day: 'Push' },
          { date: '2026-11-20', workout_day: 'Sauna' },
          { date: '2026-10-20', workout_day: 'Pull' },
        ],
      }),
    );

    expect(stats.days).toHaveLength(28);
    expect(stats.days[0]).toMatchObject({ date: START, score: 8 });
    expect(stats.days[27].date).toBe('2026-12-05');
    expect(stats.weeks.map((w) => w.weekStart)).toEqual(['2026-11-08', '2026-11-15', '2026-11-22', '2026-11-29']);
    expect(stats.current.dayScoreAvg).toBe(7);
    expect(stats.previous.dayScoreAvg).toBe(4);
    expect(stats.weeks[0].snapshot.dayScoreAvg).toBe(8);
    expect(stats.weeks[3].snapshot.dayScoreAvg).toBe(6);
    expect(stats.current).toMatchObject({ workouts: 1, saunas: 1 });
    expect(stats.previous.workouts).toBe(1);
  });

  it('pomija przelewy własne w wydatkach i sumuje kartę z gotówką', () => {
    const stats = buildMonthStats(
      START,
      rows({
        bank: [
          { id: 'a', amount: -100, booking_date: '2026-11-10', category: 'jedzenie', counterparty_name: 'Sklep', remittance: null },
          { id: 'b', amount: -500, booking_date: '2026-11-11', category: 'przelewy_wlasne', counterparty_name: null, remittance: null },
        ],
        cash: [{ id: 'c', amount: 50, transaction_date: '2026-11-12', category: 'jedzenie', note: null }],
      }),
    );
    expect(stats.expenses).toMatchObject({ total: 150, count: 2 });
    expect(stats.expenses.categories[0]).toMatchObject({ category: 'jedzenie', total: 150 });
  });
});
