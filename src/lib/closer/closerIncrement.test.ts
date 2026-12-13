import { beforeEach, expect, it, vi } from 'vitest';
import { incrementCloserDay } from './closerIncrement';

const db = vi.hoisted(() => ({ row: { sales_calls: 2, appointments: 0 } as Record<string, number>, writes: [] as Record<string, unknown>[] }));
vi.mock('./closerDayApi', () => ({ fetchCloserDay: async () => ({ ...db.row }) }));
vi.mock('./closerApi', () => ({
  upsertCloserDailyLog: async (_user: string, _week: string, entry: Record<string, unknown>) => {
    db.writes.push(entry);
    Object.assign(db.row, entry);
  },
}));

beforeEach(() => { db.row = { sales_calls: 2, appointments: 0 }; db.writes = []; });

it('liczy dwa szybkie dotknięcia i zapisuje tylko jedno pole', async () => {
  await Promise.all([
    incrementCloserDay('u', '2026-12-13', 'sales_calls', 1),
    incrementCloserDay('u', '2026-12-13', 'sales_calls', 1),
  ]);
  expect(db.row.sales_calls).toBe(4);
  expect(db.writes.every((entry) => Object.keys(entry).sort().join() === 'date,sales_calls')).toBe(true);
});

it('cofnięcie nie schodzi poniżej zera', async () => {
  await incrementCloserDay('u', '2026-12-13', 'appointments', -1);
  expect(db.row.appointments).toBe(0);
});
