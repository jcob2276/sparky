import { describe, expect, it } from 'vitest';
import { validateTrainingConstraints } from '@vanguard/domain';

describe('training constraints', () => {
  it('rejects invalid availability rather than inventing training time', () => {
    expect(validateTrainingConstraints({ availability: [{ day: 1, minutes: -20 }], equipment: [], limitations: [], revision: 1 })).not.toEqual([]);
    expect(validateTrainingConstraints({ availability: [{ day: 1, minutes: 50 }], equipment: ['barbell'], limitations: [], revision: 1 })).toEqual([]);
  });
});
