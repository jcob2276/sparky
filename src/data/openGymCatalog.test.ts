import { describe, it, expect } from 'vitest';
import { searchOpenGymCatalog, mapTargetToSparkyTags } from './openGymCatalog';

describe('openGymCatalog', () => {

  it('searches exercises by name', async () => {
    const results = await searchOpenGymCatalog('bench press', 5);
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].name.toLowerCase()).toContain('bench press');
  });

  it('ranks barbell bench above band for bare „bench press”', async () => {
    const results = await searchOpenGymCatalog('bench press', 12);
    const names = results.map((r) => r.name.toLowerCase());
    const barbell = names.findIndex((n) => n.includes('barbell') && n.includes('bench press') && !n.includes('incline'));
    const band = names.findIndex((n) => n.includes('band') && n.includes('bench press'));
    expect(barbell).toBeGreaterThanOrEqual(0);
    if (band >= 0) expect(barbell).toBeLessThan(band);
  });

  it('maps target and secondaries to Sparky tags', () => {
    const tags = mapTargetToSparkyTags('pectorals', ['triceps', 'delts']);
    expect(tags).toContain('klatka');
    expect(tags).toContain('triceps');
    expect(tags).toContain('barki');
  });
});
