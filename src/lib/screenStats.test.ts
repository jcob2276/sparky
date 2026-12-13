import { describe, expect, it } from 'vitest';
import { fullDays, heatmap, noteDays, sphereCompletion, weekOverWeek, weeklyAverages } from './screenStats';

const task = (category: string, done: boolean) => ({ title: 'x', category, done });
const days = [
  { date: '2026-12-09', day_note: 'Wigilia', daily_win_tasks: [task('cialo', true), task('konto', true)] },
  { date: '2026-12-10', day_note: null, daily_win_tasks: [task('cialo', false), task('general', true)] },
];

describe('liczby na Tydzień i Kronikę', () => {
  it('liczy sfery i pełne dni', () => {
    expect(sphereCompletion(days).map((row) => [row.label, row.percent])).toEqual([['Ciało', 50], ['Konto', 100], ['Inne', 100]]);
    expect(fullDays(days)).toEqual({ full: 1, planned: 2 });
    expect(noteDays(days)).toEqual([{ date: '2026-12-09', note: 'Wigilia', done: 2, planned: 2 }]);
  });

  it('układa pięć tygodni od poniedziałku', () => {
    const cells = heatmap(days, '2026-12-13');
    expect(cells).toHaveLength(35);
    expect(cells[0].date).toBe('2026-11-09');
    expect(cells.find((cell) => cell.date === '2026-12-09')).toMatchObject({ done: 2, planned: 2 });
  });

  it('uśrednia kolejne tygodnie, od najstarszego', () => {
    const nights = [
      { date: '2026-12-12', total_sleep_hours: 7, steps: null },
      { date: '2026-12-04', total_sleep_hours: 6, steps: null },
    ];
    expect(weeklyAverages(nights, '2026-12-13', 'total_sleep_hours', 3)).toEqual([0, 6, 7]);
  });

  it('porównuje dwa tygodnie nocy', () => {
    const nights = [
      { date: '2026-12-12', total_sleep_hours: 7, steps: null },
      { date: '2026-12-04', total_sleep_hours: 6, steps: null },
    ];
    expect(weekOverWeek(nights, '2026-12-13', 'total_sleep_hours')).toEqual({ value: 7, change: 1 });
    expect(weekOverWeek(nights, '2026-12-13', 'steps')).toBeNull();
  });
});
