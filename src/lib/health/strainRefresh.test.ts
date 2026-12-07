import { describe, expect, it } from 'vitest';
import { strainRanges } from './strainRefresh';

describe('strainRanges', () => {
  const today = '2026-12-08';

  it('recomputes a backdated day together with the days whose window includes it', () => {
    expect(strainRanges(['2026-10-01'], today)).toEqual([{ dateFrom: '2026-10-01', dateTo: '2026-10-29' }]);
  });

  it('covers both ends of a moved workout and merges overlapping windows', () => {
    expect(strainRanges(['2026-12-05', '2026-11-20'], today)).toEqual([{ dateFrom: '2026-11-20', dateTo: today }]);
    expect(strainRanges(['2026-12-01', '2026-08-01'], today)).toEqual([
      { dateFrom: '2026-08-01', dateTo: '2026-08-29' },
      { dateFrom: '2026-12-01', dateTo: today },
    ]);
  });

  it('ignores future and empty dates', () => {
    expect(strainRanges(['2026-12-09', ''], today)).toEqual([]);
  });
});
