import { describe, expect, it } from 'vitest';
import { summarizeRecordedCalls } from './closerTodayCalls';

describe('summarizeRecordedCalls', () => {
  it('counts calls, sums duration and averages only scored calls', () => {
    expect(summarizeRecordedCalls([
      { duration_seconds: 1800, ai_score: 7 },
      { duration_seconds: 1200, ai_score: null },
      { duration_seconds: null, ai_score: 8 },
    ])).toEqual({ count: 3, totalSeconds: 3000, avgScore: 7.5 });
  });

  it('handles a day without recordings', () => {
    expect(summarizeRecordedCalls([])).toEqual({ count: 0, totalSeconds: 0, avgScore: null });
  });
});
