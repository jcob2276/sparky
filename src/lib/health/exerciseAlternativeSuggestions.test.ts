import { describe, expect, it } from 'vitest';
import { suggestAlternatives } from './exerciseAlternativeSuggestions';

describe('suggestAlternatives', () => {
  it('suggests the closest movements first and skips what is already linked', () => {
    const forDeadlift = suggestAlternatives('Martwy ciąg', []);
    expect(forDeadlift[0]).toBe('Martwy ciąg rumuński');
    expect(suggestAlternatives('Martwy ciąg', ['Martwy ciąg rumuński'])).not.toContain('Martwy ciąg rumuński');
  });

  it('pairs barbell and dumbbell bench press', () => {
    expect(suggestAlternatives('Wyciskanie płaskie', [])).toContain('Wyciskanie hantli na ławce');
  });

  it('pairs pull-ups with the pulldown', () => {
    expect(suggestAlternatives('Podciąganie nachwytem', [])).toEqual(expect.arrayContaining(['Lat Pulldown']));
  });

  it('never suggests the exercise itself or wellness entries', () => {
    const list = suggestAlternatives('Przysiad ze sztangą', []);
    expect(list).not.toContain('Przysiad ze sztangą');
    expect(list).not.toContain('Sauna');
  });
});
