import { describe, expect, it } from 'vitest';
import { foldPl, formatPace } from '@vanguard/domain';

describe('foldPl', () => {
  it('lowercases and strips Polish diacritics, including ł', () => {
    expect(foldPl('Żółć ŁÓDŹ Wyciskanie Sztangi')).toBe('zolc lodz wyciskanie sztangi');
  });
});

describe('formatPace', () => {
  it('rounds whole seconds before splitting minutes', () => {
    expect(formatPace(299.6)).toBe('5:00');
    expect(formatPace(325)).toBe('5:25');
  });
});
