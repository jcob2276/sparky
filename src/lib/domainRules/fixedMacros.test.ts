import { describe, expect, it } from 'vitest';
import { resolveFixedMacros } from '@vanguard/domain';

describe('resolveFixedMacros', () => {
  it('liczy węglowodany jako resztę energii', () => {
    expect(resolveFixedMacros({ fixed_kcal: 2250, fixed_protein_g: 170, fixed_fat_g: 50 }))
      .toEqual({ kcal: 2250, protein: 170, fat: 50, carbs: 280 });
  });

  it('zwraca null, gdy brakuje wartości albo makro przekraczają energię', () => {
    expect(resolveFixedMacros({ fixed_kcal: 2250, fixed_protein_g: 170 })).toBeNull();
    expect(resolveFixedMacros({ fixed_kcal: 1000, fixed_protein_g: 170, fixed_fat_g: 50 })).toBeNull();
    expect(resolveFixedMacros(null)).toBeNull();
  });
});
