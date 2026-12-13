import type { ImpactFactor } from '@vanguard/domain';
import { describe, expect, it } from 'vitest';
import { buildLevers } from './correlationLevers';

const item = (over: Partial<ImpactFactor>): ImpactFactor => ({
  id: `${over.x_metric}-${over.y_metric}`, x_metric: 'caffeine_mg', y_metric: 'recovery', x_label: 'Kofeina', y_label: 'Recovery',
  lag_days: 1, r: -0.4, n: 28, p: 0.01, ci_lower: -0.6, ci_upper: -0.1, ci_crosses_zero: false, is_stable: true,
  evidence_level: 'confirmed', natural_effect: '-7.1 pkt (na każde +43.4 jedn.)', decision_value: 0.4, scatter: [],
  method: 'pearson', category: 'food' as ImpactFactor['category'], ...over,
});

describe('buildLevers', () => {
  it('składa skutki jednego czynnika w jedną kartę i pokazuje zysk ze zmiany', () => {
    const { levers, odd } = buildLevers([item({}), item({ y_metric: 'sleep_efficiency', y_label: 'Efektywność snu', natural_effect: '-1.3 (na każde +43.4 jedn.)' })]);
    expect(odd).toEqual([]);
    expect(levers).toHaveLength(1);
    expect(levers[0].title).toBe('Mniej kofeiny');
    expect(levers[0].effects.map((effect) => effect.change)).toEqual(['+7.1 pkt', '+1.3']);
  });

  it('odkłada na bok wynik sprzeczny z rozsądkiem i pomija to, na co nie ma wpływu', () => {
    const { levers, odd } = buildLevers([
      item({ x_metric: 'last_coffee_hour', y_metric: 'deep_sleep_h', x_label: 'Godzina kawy', y_label: 'Sen głęboki', r: 0.4 }),
      item({ x_metric: 'strain', y_metric: 'recovery', r: 0.4 }),
    ]);
    expect(levers).toEqual([]);
    expect(odd).toEqual(['Godzina kawy: Sen głęboki']);
  });

  it('nie ufa godzinie zaśnięcia zawiniętej przez północ', () => {
    const wrapped = item({ x_metric: 'bedtime_hour', y_metric: 'day_score', r: 0.4, scatter: [{ day: '2026-12-10', x: 2, y: 5 }] });
    expect(buildLevers([wrapped])).toEqual({ levers: [], odd: [] });
  });
});
