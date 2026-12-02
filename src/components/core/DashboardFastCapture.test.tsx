import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ListTodo, Search } from 'lucide-react';
import { DashboardFastCaptureMenu } from './DashboardFastCapture';

describe('DashboardFastCaptureMenu', () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => vi.useRealTimers());

  it('uses the canonical dialog and closes after an action', () => {
    const action = vi.fn();
    const onClose = vi.fn();
    render(
      <DashboardFastCaptureMenu
        show
        onClose={onClose}
        items={[{ label: 'Jedzenie', emoji: '🍎', color: 'red', action }]}
        tools={[{ label: 'Szukaj', icon: Search, action: vi.fn() }]}
      />,
    );

    expect(screen.getByRole('dialog', { name: 'Szybkie akcje' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Jedzenie' }));
    expect(action).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();
  });


  it('separates logging from navigation and shows an urgent counter on the matching tile', () => {
    render(
      <DashboardFastCaptureMenu
        show
        onClose={vi.fn()}
        items={[{ label: 'Trening', emoji: '', color: 'red', action: vi.fn() }]}
        tools={[{ label: 'Zadania', icon: ListTodo, action: vi.fn(), route: 'todo' }]}
        badges={{ todo: 3 }}
      />,
    );
    expect(screen.getByRole('region', { name: 'Rejestruj' })).toHaveTextContent('Trening');
    expect(screen.getByRole('region', { name: 'Przejdź do' })).toHaveTextContent('Zadania');
    expect(screen.getByRole('button', { name: 'Zadania, 3 pilnych' })).toHaveTextContent('3');
  });

  it('keeps both logging tiles available when a meal is suggested', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 2, 12));
    const meal = vi.fn();
    render(
      <DashboardFastCaptureMenu
        show
        onClose={vi.fn()}
        items={[
          { id: 'training', label: 'Centrum aktywności', emoji: '', color: 'var(--color-warning)', action: vi.fn() },
          { id: 'meal', label: 'Posiłek', emoji: '', color: 'var(--color-success)', action: meal },
        ]}
        tools={[]}
      />,
    );

    const log = within(screen.getByRole('region', { name: 'Rejestruj' }));
    expect(log.getAllByRole('button')).toHaveLength(2);
    expect(log.getByRole('button', { name: 'Centrum aktywności' })).toBeInTheDocument();
    const mealTile = log.getByRole('button', { name: 'Posiłek' });
    expect(mealTile).toHaveTextContent('Zapisz obiad');
    fireEvent.click(mealTile);
    expect(meal).toHaveBeenCalledOnce();
  });
});
