import { describe, expect, it } from 'vitest';
import { parsePhysiqueAnalysis } from './physiqueApi';

const valid = {
  overall_score: 72,
  body_fat_estimate: '14%',
  body_fat_num: 14,
  symmetry_score: 70,
  conditioning_score: 68,
  proportion_score: 75,
  coaching_summary: 'OK',
  priorities: ['Barki'],
  muscle_groups: [{ name: 'Barki', score: 60, status: 'lagging', notes: '' }],
  analyzed_at: '2026-12-01T10:00:00Z',
};

describe('parsePhysiqueAnalysis', () => {
  it('przepuszcza pełną analizę', () => {
    expect(parsePhysiqueAnalysis(valid)).toEqual(valid);
  });

  it('uzupełnia brakujące listy zamiast wysypać modal', () => {
    const { muscle_groups: _groups, priorities: _priorities, ...partial } = valid;
    const parsed = parsePhysiqueAnalysis(partial);
    expect(parsed?.muscle_groups).toEqual([]);
    expect(parsed?.priorities).toEqual([]);
  });

  it('odrzuca zapis bez wyników liczbowych', () => {
    expect(parsePhysiqueAnalysis({ coaching_summary: 'stary format' })).toBeNull();
    expect(parsePhysiqueAnalysis(null)).toBeNull();
    expect(parsePhysiqueAnalysis([valid])).toBeNull();
  });

  it('pomija uszkodzone grupy mięśni', () => {
    const parsed = parsePhysiqueAnalysis({ ...valid, muscle_groups: [{ name: 'X', score: 'wysoko', status: 'strong' }, valid.muscle_groups[0]] });
    expect(parsed?.muscle_groups).toHaveLength(1);
  });
});
