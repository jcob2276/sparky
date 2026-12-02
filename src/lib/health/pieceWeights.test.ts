import { describe, expect, it } from 'vitest';
import { pieceWeightHint, typicalPiece } from './pieceWeights';

describe('pieceWeightHint', () => {
  it('flags a banana logged at peel-on weight', () => {
    expect(pieceWeightHint('Banan', 183)).toMatchObject({ label: 'banan', grams: 118, note: 'bez skórki' });
  });

  it('stays quiet for a normal single piece and for whole multiples', () => {
    expect(pieceWeightHint('Banan', 120)).toBeNull();
    expect(pieceWeightHint('Jajecznica z 3 jaj', 150)).toBeNull();
    expect(pieceWeightHint('Jajko', 100)).toBeNull();
  });

  it('ignores unknown foods and empty grams', () => {
    expect(pieceWeightHint('Kurczak w panierce', 300)).toBeNull();
    expect(pieceWeightHint('Banan', 0)).toBeNull();
  });

  it('does not match cherry tomatoes as a whole tomato', () => {
    expect(typicalPiece('Pomidorki koktajlowe')).toBeNull();
  });
});
