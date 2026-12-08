import { describe, expect, it } from 'vitest';
import { shouldEvaluateRecommendation } from '@vanguard/domain';

describe('shouldEvaluateRecommendation', () => {
  it('only admits accepted recommendations that still await evaluation', () => {
    expect(shouldEvaluateRecommendation('pending', 'accepted')).toBe(true);
    expect(shouldEvaluateRecommendation('pending', 'proposed')).toBe(false);
    expect(shouldEvaluateRecommendation('pending', 'rejected')).toBe(false);
    expect(shouldEvaluateRecommendation('evaluated', 'accepted')).toBe(false);
  });
});
