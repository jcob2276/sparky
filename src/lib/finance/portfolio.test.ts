import { describe, expect, it } from 'vitest';
import { computeNetWorthGoal, computePortfolioTotals, layoutTreemap, valueHoldings, type HoldingInput } from '@vanguard/domain';

const holding = (id: string, overrides: Partial<HoldingInput> = {}): HoldingInput => ({
  id,
  ticker: id.toUpperCase(),
  name: id,
  assetClass: 'etf',
  quantity: 10,
  avgCostPln: 100,
  targetWeightPct: null,
  ...overrides,
});

describe('valueHoldings', () => {
  it('preserves foreign purchase costs without inventing a PLN gain, and uses an explicit screenshot valuation', () => {
    const rows = valueHoldings([
      holding('btc', { assetClass: 'crypto', quantity: 0.00333335, avgCostPln: 0, avgCostCurrency: 'USD', avgCostOriginal: 81000 }),
      holding('stock', { quantity: 0.5, avgCostPln: 200, snapshotPricePln: 220, snapshotSource: 'user_screenshot' }),
    ], { BTC: { pricePln: 300000, changePct: 1, asOf: null } });
    expect(rows[0]).toMatchObject({ valuePln: 1000.01, pnlPct: null, hasCostBasis: false, avgCostOriginal: 81000 });
    expect(rows[1]).toMatchObject({ valuePln: 110, pnlPln: 10, valuationSource: 'snapshot' });
    expect(computePortfolioTotals(rows)).toMatchObject({ pnlPct: null, incompleteCostCount: 1, snapshotCount: 1 });
  });
  it('values by quote, falls back to cost without quote, and computes weights', () => {
    const rows = valueHoldings(
      [holding('a'), holding('b', { quantity: 5, avgCostPln: 200 })],
      { A: { pricePln: 150, changePct: 2, asOf: null } },
    );

    expect(rows[0]).toMatchObject({ valuePln: 1500, costPln: 1000, pnlPln: 500, pnlPct: 50, hasQuote: true });
    expect(rows[1]).toMatchObject({ valuePln: 1000, hasQuote: false, dayChangePln: 0 });
    expect(rows[0].weightPct + rows[1].weightPct).toBeCloseTo(100, 1);
    expect(rows[0].dayChangePln).toBeCloseTo(29.41, 2);
  });

  it('summarizes totals and counts unquoted positions', () => {
    const rows = valueHoldings([holding('a'), holding('b')], { A: { pricePln: 110, changePct: 1, asOf: null } });
    const totals = computePortfolioTotals(rows);

    expect(totals.valuePln).toBe(2100);
    expect(totals.pnlPln).toBe(100);
    expect(totals.unquotedCount).toBe(1);
  });
});

describe('layoutTreemap', () => {
  it('fills the whole area with rectangles proportional to value', () => {
    const rects = layoutTreemap([
      { id: 'a', value: 60 },
      { id: 'b', value: 30 },
      { id: 'c', value: 10 },
    ]);
    const area = (id: string) => {
      const rect = rects.find((item) => item.id === id)!;
      return rect.w * rect.h;
    };

    expect(rects).toHaveLength(3);
    expect(rects.reduce((sum, rect) => sum + rect.w * rect.h, 0)).toBeCloseTo(10000, 3);
    expect(area('a') / area('b')).toBeCloseTo(2, 3);
  });

  it('ignores non-positive values and empty input', () => {
    expect(layoutTreemap([])).toEqual([]);
    expect(layoutTreemap([{ id: 'x', value: 0 }])).toEqual([]);
  });
});

describe('computeNetWorthGoal', () => {
  it('reports progress and months with savings and return', () => {
    const result = computeNetWorthGoal({ netWorth: 30000, target: 100000, monthlySaving: 2000, annualReturnPct: 6 });

    expect(result.progressPct).toBe(30);
    expect(result.remaining).toBe(70000);
    expect(result.monthsToGoal).toBeGreaterThan(24);
    expect(result.monthsToGoal).toBeLessThan(36);
  });

  it('returns null months when the goal is unreachable and zero when reached', () => {
    expect(computeNetWorthGoal({ netWorth: 1000, target: 100000, monthlySaving: 0, annualReturnPct: 0 }).monthsToGoal).toBeNull();
    expect(computeNetWorthGoal({ netWorth: 120000, target: 100000, monthlySaving: 0, annualReturnPct: 0 })).toMatchObject({ reached: true, monthsToGoal: 0 });
  });
});
