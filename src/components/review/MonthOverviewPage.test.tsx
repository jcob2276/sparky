import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { buildMonthStats, fetchMonthStats } from '../../lib/goal/reviewMonthContext.data';
import MonthOverviewPage from './MonthOverviewPage';

vi.mock('../../store/useStore', () => ({ useUserId: () => 'owner' }));
vi.mock('../../lib/date', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../lib/date')>(),
  getTodayWarsaw: () => '2026-12-07',
}));
vi.mock('../../lib/goal/reviewMonthContext.data', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../lib/goal/reviewMonthContext.data')>(),
  fetchMonthStats: vi.fn(),
}));

it('opens the four completed weeks from History and renders all 28 days', async () => {
  const stats = buildMonthStats('2026-11-08', {
    wins: [], scores: [], sleep: [], phone: [], nutrition: [], workouts: [], habits: [], bank: [], cash: [],
  });
  vi.mocked(fetchMonthStats).mockResolvedValue(stats);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter><MonthOverviewPage /></MemoryRouter>
    </QueryClientProvider>,
  );

  expect(screen.getByRole('heading', { name: 'Podsumowanie 28 dni' })).toBeVisible();
  expect(screen.getByRole('link', { name: 'Wróć do historii' })).toHaveAttribute('href', '/historia');
  expect(await screen.findAllByTitle(/ocena brak/)).toHaveLength(28);
  expect(fetchMonthStats).toHaveBeenCalledWith('owner', { periodStart: '2026-11-08', periodEnd: '2026-12-05' });
});
