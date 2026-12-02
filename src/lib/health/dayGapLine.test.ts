import { describe, expect, it } from 'vitest';
import { dayGapLine, fiberTargetFor, proteinPerKg } from './dayGapLine';

const fiber = (total: number, known: number, items: number) => ({ total, known, items });

describe('dayGapLine', () => {
  it('names the nutrient furthest behind its target', () => {
    expect(dayGapLine({ hasEntries: true, proteinG: 125, proteinTarget: 170, fiber: fiber(3, 4, 4), fiberTarget: 32 }))
      .toBe('Błonnik najdalej od celu: 3 z 32 g.');
  });

  it('says only the one that is behind when the other reached its target', () => {
    expect(dayGapLine({ hasEntries: true, proteinG: 120, proteinTarget: 170, fiber: fiber(35, 3, 3), fiberTarget: 32 }))
      .toBe('Białko: 120 z 170 g.');
  });

  it('confirms when both are reached', () => {
    expect(dayGapLine({ hasEntries: true, proteinG: 170, proteinTarget: 170, fiber: fiber(33, 3, 3), fiberTarget: 32 }))
      .toBe('Białko i błonnik osiągnięte.');
  });

  it('marks a partial fibre total as known instead of pretending it is complete', () => {
    expect(dayGapLine({ hasEntries: true, proteinG: 160, proteinTarget: 170, fiber: fiber(3, 1, 4), fiberTarget: 32 }))
      .toBe('Błonnik najdalej od celu: znane 3 z 32 g.');
  });

  it('shows nothing without entries, targets or any fibre data', () => {
    expect(dayGapLine({ hasEntries: false, proteinG: 0, proteinTarget: 170, fiber: fiber(0, 0, 0), fiberTarget: 32 })).toBeNull();
    expect(dayGapLine({ hasEntries: true, proteinG: 10, proteinTarget: null, fiber: fiber(0, 0, 2), fiberTarget: 32 })).toBeNull();
  });
});

describe('targets and ratios', () => {
  it('derives the fibre target from energy (14 g per 1000 kcal)', () => {
    expect(fiberTargetFor(2250)).toBe(32);
    expect(fiberTargetFor(null)).toBeNull();
  });

  it('computes protein per kg and ignores implausible weights', () => {
    expect(proteinPerKg(170, 75)).toBe(2.3);
    expect(proteinPerKg(170, null)).toBeNull();
    expect(proteinPerKg(170, 5)).toBeNull();
  });
});
