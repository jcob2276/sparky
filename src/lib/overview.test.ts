import { describe, expect, it } from 'vitest';
import { lateScreenSleep, overdueTodos, screenDays, sleepNights, upcomingTodos } from './overview';
import { shiftDateStr } from './date';

const move = (title: string, planned_for: string, status = 'todo') => ({ id: title, title, status, planned_for, completed_at: null, project_id: null });
const night = (date: string, hours: number | null) => ({ date, total_sleep_hours: hours, hrv_avg: null, rhr_avg: null, readiness_score: null, sleep_score: null });

describe('overview', () => {
  it('splits todos into overdue and upcoming', () => {
    const moves = [move('stare', '2026-12-01'), move('dzis', '2026-12-13'), move('zrobione', '2026-12-01', 'done')];
    expect(overdueTodos(moves, '2026-12-13').map((m) => m.title)).toEqual(['stare']);
    expect(upcomingTodos(moves, '2026-12-13').map((m) => m.title)).toEqual(['dzis']);
  });

  it('keeps the latest recorded nights in order', () => {
    const oura = [night('2026-12-12', 7), night('2026-12-10', 6), night('2026-12-11', null)];
    expect(sleepNights(oura, 2).map((n) => n.hours)).toEqual([6, 7]);
  });

  it('pairs a phone day with the following night and needs three of each', () => {
    const days = Array.from({ length: 6 }, (_, i) => shiftDateStr('2026-12-01', i));
    const phone = days.map((date, i) => ({ date, total_minutes: 100, late_night_minutes: i < 3 ? 60 : 0 }));
    const oura = days.map((date, i) => night(shiftDateStr(date, 1), i < 3 ? 5 : 7));
    expect(lateScreenSleep(phone, oura)).toEqual({ late: 5, calm: 7, nights: 6 });
    expect(lateScreenSleep(phone.slice(0, 4), oura)).toBeNull();
  });

  it('leaves today out of the screen week', () => {
    const rows = [{ date: '2026-12-13', device: 'mac' as const, total_minutes: 60, apps: [] }, { date: '2026-12-12', device: 'iphone' as const, total_minutes: 90, apps: [] }];
    const week = screenDays(rows, '2026-12-13');
    expect(week).toHaveLength(7);
    expect(week[6]).toEqual({ date: '2026-12-12', iphone: 1.5, mac: 0 });
  });
});
