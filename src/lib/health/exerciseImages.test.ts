import { describe, expect, it } from 'vitest';
import index from '../../data/exerciseImageIndex.json';
import { POLISH_TO_ENGLISH, polishNamesMissingFromIndex } from './exerciseImages';
import { EXERCISES } from '../../data/exercises';
import { foldPl } from '@vanguard/domain';

describe('exercise image mapping', () => {
  it('points every mapped Polish exercise at a name that exists in the image index', () => {
    expect(polishNamesMissingFromIndex(index)).toEqual([]);
  });

  it('covers the standard strength exercises from the log list', () => {
    const covered = new Set(Object.keys(POLISH_TO_ENGLISH).map(foldPl));
    const strength = EXERCISES.filter((e) => !e.tags.some((t) => ['plyo', 'wellness'].includes(t)));
    const missing = strength.filter((e) => !covered.has(foldPl(e.name))).map((e) => e.name);
    expect(missing).toEqual([]);
  });
});
