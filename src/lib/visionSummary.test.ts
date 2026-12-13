import { describe, expect, it } from 'vitest';
import { visionSummary } from './visionSummary';

describe('visionSummary', () => {
  it('uses the newest reading of each eye', () => {
    const result = visionSummary([{ eye_measured: 'left', diopters: -5 }, { eye_measured: 'left', diopters: -4.5 }, { eye_measured: 'right', diopters: -3.25 }]);
    expect(result).toEqual({ left: -4.5, right: -3.25, difference: 1.25, glasses: { left: -3, right: -1.75 } });
  });
});
