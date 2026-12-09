import { describe, expect, it } from 'vitest';
import { computeDueReviews, sprintFirstSunday, weekStartOf } from './reviewCycle';
import { shiftDateStr } from '../date';

const state = (today: string, over: Partial<{ weeksDone: string[]; monthsDone: string[]; sprintsDone: string[] }> = {}) => ({
  today,
  weeksDone: new Set(over.weeksDone ?? []),
  monthsDone: new Set(over.monthsDone ?? []),
  sprintsDone: new Set(over.sprintsDone ?? []),
});

describe('computeDueReviews', () => {
  it('w niedzielę startu sprintu 4 wymaga: sprintu 3, potem ostatniego zamkniętego tygodnia (nd–sb)', () => {
    const due = computeDueReviews(state('2026-11-08'));
    expect(due.map((d) => d.key)).toEqual(['sprint:2026-3', 'week:2026-11-01']);
    const sprint = due[0];
    expect(sprint.periodStart).toBe('2026-08-16');
    expect(sprint.periodEnd).toBe('2026-11-07');
    expect(sprint.nextStart).toBe('2026-11-08');
    expect(sprint.nextEnd).toBe('2027-01-30');
    const week = due[1];
    expect(week.periodStart).toBe('2026-11-01');
    expect(week.periodEnd).toBe('2026-11-07');
    expect(week.nextStart).toBe('2026-11-08');
    expect(week.nextEnd).toBe('2026-11-14');
  });

  it('w niedzielę 29.11 wymaga zamknięcia poprzednich 7 dni (22.11–28.11) i planu na 29.11–05.12', () => {
    const due = computeDueReviews(state('2026-11-29', { sprintsDone: ['2026-3'] }));
    expect(due.map((d) => d.key)).toEqual(['week:2026-11-22']);
    expect(due[0].periodStart).toBe('2026-11-22');
    expect(due[0].periodEnd).toBe('2026-11-28');
    expect(due[0].nextStart).toBe('2026-11-29');
    expect(due[0].nextEnd).toBe('2026-12-05');
  });

  it('krótki sprint 5 na końcu roku osobistego zamyka 4 tygodnie, nie 12', () => {
    const due = computeDueReviews(state('2027-03-01', { weeksDone: ['2027-02-21'] }));
    const sprint = due.find((d) => d.kind === 'sprint')!;
    expect(sprint.key).toBe('sprint:2026-5');
    expect(sprint.periodStart).toBe('2027-01-31');
    expect(sprint.periodEnd).toBe('2027-02-27');
    expect(sprint.nextStart).toBe('2027-02-28');
  });

  it('po zamknięciu wszystkiego nic nie jest zaległe', () => {
    const due = computeDueReviews(state('2026-11-08', {
      sprintsDone: ['2026-3'],
      weeksDone: ['2026-11-01'],
    }));
    expect(due).toEqual([]);
  });

  it('w środku tygodnia wymaga tylko poprzedniego tygodnia (nd–sb), bieżący dopiero od kolejnej niedzieli', () => {
    const open = computeDueReviews(state('2026-11-11', { sprintsDone: ['2026-3'] }));
    expect(open.map((d) => d.key)).toEqual(['week:2026-11-01']);
    const closed = computeDueReviews(state('2026-11-11', { sprintsDone: ['2026-3'], weeksDone: ['2026-11-01'] }));
    expect(closed).toEqual([]);
  });

  it('miesiąc 1 sprintu 4 jest wymagany od niedzieli po zakończeniu czwartego tygodnia (sobota 05.12)', () => {
    const before = computeDueReviews(state('2026-12-05', { sprintsDone: ['2026-3'], weeksDone: ['2026-11-22'] }));
    expect(before.find((d) => d.kind === 'month')).toBeUndefined();
    const sunday = computeDueReviews(state('2026-12-06', { sprintsDone: ['2026-3'], weeksDone: ['2026-11-29'] }));
    expect(sunday.map((d) => d.key)).toEqual(['month:2026-11-08']);
    expect(sunday[0].periodStart).toBe('2026-11-08');
    expect(sunday[0].periodEnd).toBe('2026-12-05');
    expect(sunday[0].nextStart).toBe('2026-12-06');
    expect(sunday[0].nextEnd).toBe('2027-01-02');
  });

  it('kolejność to sprint, miesiąc, tydzień', () => {
    const due = computeDueReviews(state('2027-01-03', { sprintsDone: ['2026-3'] }));
    expect(due.map((d) => d.kind)).toEqual(['month', 'month', 'week']);
    const withSprint = computeDueReviews(state('2027-01-03'));
    expect(withSprint[0].kind).toBe('sprint');
  });
});

describe('daty pomocnicze', () => {
  it('weekStartOf zwraca niedzielę rozpoczynającą tydzień (nd–sb)', () => {
    expect(weekStartOf('2026-11-29')).toBe('2026-11-29');
    expect(weekStartOf('2026-11-28')).toBe('2026-11-22');
    expect(weekStartOf('2026-11-23')).toBe('2026-11-22');
    expect(weekStartOf('2026-11-08')).toBe('2026-11-08');
    expect(weekStartOf('2026-11-09')).toBe('2026-11-08');
  });
  it('sprint startujący w niedzielę ma pierwszy tydzień od tej samej niedzieli', () => {
    expect(sprintFirstSunday('2026-11-08')).toBe('2026-11-08');
    expect(shiftDateStr('2026-11-08', 83)).toBe('2027-01-30');
  });
});
