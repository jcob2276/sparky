import { describe, expect, it } from 'vitest';
import { daysBetweenDateStr } from './date';

describe('daysBetweenDateStr', () => {
  it('liczy dni kalendarzowe w obie strony', () => {
    expect(daysBetweenDateStr('2026-12-01', '2026-12-08')).toBe(7);
    expect(daysBetweenDateStr('2026-12-08', '2026-12-01')).toBe(-7);
    expect(daysBetweenDateStr('2026-12-08', '2026-12-08')).toBe(0);
  });

  it('nie gubi dnia przy zmianie czasu', () => {
    expect(daysBetweenDateStr('2026-03-28', '2026-03-30')).toBe(2);
    expect(daysBetweenDateStr('2026-10-24', '2026-10-26')).toBe(2);
  });
});
