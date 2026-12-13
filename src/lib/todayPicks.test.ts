import { describe, expect, it } from 'vitest';
import { bedtimeBefore, formatSleepHours, overdueNeedingDecision } from './todayPicks';

const todo = (id: string, due: string | null, status = 'open') => ({ id, title: id, status, due_date: due });

describe('reguły ekranu Dziś', () => {
  it('pyta o decyzję dopiero po kilku dniach i tylko o dwa najstarsze', () => {
    const list = [todo('wczoraj', '2026-12-12'), todo('stare', '2026-12-01'), todo('starsze', '2026-11-20'),
      todo('trzecie', '2026-12-05'), todo('zrobione', '2026-11-01', 'done'), todo('bez terminu', null)];
    expect(overdueNeedingDecision(list, '2026-12-13').map((row) => row.id)).toEqual(['starsze', 'stare']);
  });

  it('liczy porę zgaszenia telefonu od pierwszego spotkania', () => {
    expect(bedtimeBefore('08:00')).toBe('23:00');
    expect(bedtimeBefore('07:00')).toBe('22:00');
    expect(bedtimeBefore('12:00')).toBe('23:00');
  });

  it('zapisuje sen jako godziny i minuty', () => {
    expect(formatSleepHours(7.58)).toBe('7 h 35');
    expect(formatSleepHours(6)).toBe('6 h 00');
  });
});
