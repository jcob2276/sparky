import { describe, expect, it } from 'vitest';
import { stickProfile } from './exerciseStickProfile';

describe('exerciseStickProfile', () => {
  it('uses slower tempos for compound lifts and faster for accessories', () => {
    expect(stickProfile('deadlift').durationMs).toBeGreaterThan(stickProfile('curl').durationMs);
    expect(stickProfile('squat').durationMs).toBeGreaterThan(stickProfile('row').durationMs);
  });

  it('selects horizontal layouts for specific motions', () => {
    expect(stickProfile('bench').layout).toBe('bench');
    expect(stickProfile('pushup').layout).toBe('pushup');
    expect(stickProfile('hipthrust').layout).toBe('hipthrust');
    expect(stickProfile('ohp').layout).toBe('upright');
  });

  it('provides geometry for bar position and active-bob tuning', () => {
    expect(stickProfile('squat').barY).toBeLessThan(stickProfile('deadlift').barY);
    expect(stickProfile('bench').barY).toBeGreaterThan(stickProfile('ohp').barY);
    expect(stickProfile('hipthrust').activeBobPx).toBeGreaterThan(stickProfile('bench').activeBobPx);
  });
});

