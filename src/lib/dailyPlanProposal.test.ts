import { describe, expect, it } from 'vitest';
import { defaultPillarProject, kpiSlotHint, suggestDailyKpiTarget, type PillarProjectBinding } from './dailyPlanProposal';

const pillarBindings: PillarProjectBinding[] = [
  {
    pillar: 'cialo',
    projectId: 'p-gym',
    kpis: [{ id: 'k1', name: 'Treningi', current: 0, target: 3 }],
  },
];

describe('buildDailyPlanProposal', () => {

  it('suggests daily KPI chunk from weekly target', () => {
    expect(suggestDailyKpiTarget([{ id: 'k1', name: 'Diale', current: 0, target: 20 }])).toBe('4');
    expect(suggestDailyKpiTarget([{ id: 'k1', name: 'A', current: 0, target: 3 }])).toBe('1');
    expect(suggestDailyKpiTarget([])).toBeNull();
  });
});

describe('kpiSlotHint', () => {
  it('describes auto rollup for single KPI', () => {
    const h = kpiSlotHint([{ id: 'k1', name: 'Outreach', current: 0, target: 20 }]);
    expect(h.autoTarget).toBe('4');
    expect(h.rollupReady).toBe(true);
    expect(h.message).toContain('Outreach');
  });

  it('picks largest-gap KPI on multi-KPI projects', () => {
    const h = kpiSlotHint([
      { id: 'k1', name: 'A', current: 0, target: 10 },
      { id: 'k2', name: 'B', current: 0, target: 5 },
    ]);
    expect(h.autoTarget).toBe('2');
    expect(h.rollupReady).toBe(true);
    expect(h.message).toContain('A');
  });
});

describe('defaultPillarProject', () => {
  it('returns first binding for pillar', () => {
    expect(defaultPillarProject('cialo', pillarBindings)?.projectId).toBe('p-gym');
    expect(defaultPillarProject('duch', pillarBindings)).toBeNull();
  });
  it('prefers sprint focus project', () => {
    const bindings: PillarProjectBinding[] = [
      { pillar: 'konto', projectId: 'p-a', kpis: [] },
      { pillar: 'konto', projectId: 'p-b', kpis: [] },
    ];
    expect(defaultPillarProject('konto', bindings, ['p-b'])?.projectId).toBe('p-b');
  });
});
