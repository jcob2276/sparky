import { assertEquals } from 'https://deno.land/std@0.208.0/assert/mod.ts';
import { expiredProposals } from './closeExpired.ts';

Deno.test('closeExpired — only proposals whose window ended before today', () => {
  const rows = [
    { id: 'old', created_at: '2026-12-01T12:00:00Z', evaluation_window_days: 7 },
    { id: 'ends-today', created_at: '2026-12-06T12:00:00Z', evaluation_window_days: 7 },
    { id: 'open', created_at: '2026-12-12T12:00:00Z', evaluation_window_days: 7 },
  ];
  assertEquals(expiredProposals(rows, '2026-12-13'), ['old']);
});
