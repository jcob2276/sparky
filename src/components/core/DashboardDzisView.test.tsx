import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DashboardDzisView, type DashboardDzisViewProps } from './DashboardDzisView';
import { parseTodayLayout } from '../../lib/todayLayout';

// The children own unrelated network queries; this test covers the real section renderer.
vi.mock('../terminy/UrgentObligationsBanner', () => ({ UrgentObligationsBanner: () => <p>Urgent obligations</p> }));
vi.mock('../terminy/UpcomingObligationsStrip', () => ({ UpcomingObligationsStrip: () => null }));
vi.mock('./bodyMeasure/BodyMeasureBanner', () => ({ default: () => <p>Measurement reminder</p> }));
vi.mock('../biometrics/DailyStrainCard', () => ({ default: () => <p>Recovery</p> }));
vi.mock('./today/TodayHero', () => ({ default: () => <p>Brief</p> }));
vi.mock('./today/DayTasks', () => ({ default: () => <p>Daily tasks</p> }));
vi.mock('./today/FoodCard', () => ({ default: () => <p>Food log</p> }));
vi.mock('./today/SalesQuickAdd', () => ({ default: () => <p>Sales</p> }));
vi.mock('./today/NextEvents', () => ({ default: () => <p>Next events</p> }));
vi.mock('./today/EveningPanel', () => ({ default: () => <p>Evening panel</p>, EveningHeadline: () => <p>Evening headline</p> }));
vi.mock('./today/DirectionCard', () => ({ default: () => <p>Direction</p> }));
vi.mock('./today/TodoCard', () => ({ default: () => <p>Todo list</p> }));
vi.mock('./slide/RealitySlideCard', () => ({ default: () => <p>Slide</p> }));

const props: DashboardDzisViewProps = {
  userId: 'owner', layout: parseTodayLayout(null), layoutLoading: false, layoutError: false,
  saving: false, editing: false, onEdit: () => {}, onCloseEditor: () => {},
  onSaveLayout: async () => {}, onRetryLayout: () => {}, plan: { todayWin: null },
  nutritionKey: 0, workoutKey: 0, onFoodSaved: () => {}, onOpenTerminy: () => {},
  weeklyReviewDue: false, onOpenWeeklyReview: () => {},
};
afterEach(() => { cleanup(); vi.useRealTimers(); });

it('keeps the saved order of the other cards and the fixed reminders', () => {
  const layout = parseTodayLayout(null);
  layout.sections = [
    { id: 'slide', visible: true },
    { id: 'recovery', visible: true },
    ...layout.sections.filter(section => section.id !== 'slide' && section.id !== 'recovery')
      .map(section => ({ ...section, visible: false })),
  ];
  const { container } = render(<DashboardDzisView {...props} layout={layout} />);
  expect([...container.querySelectorAll('[data-today-section]')].map(node => node.getAttribute('data-today-section')))
    .toEqual(['recovery', 'slide']);
  expect(screen.getByText('Direction')).toBeInTheDocument();
  expect(screen.getByText('Daily tasks')).toBeInTheDocument();
  expect(screen.getByText('Food log')).toBeInTheDocument();
  expect(screen.getByText('Urgent obligations')).toBeInTheDocument();
  expect(screen.getByText('Measurement reminder')).toBeInTheDocument();
});

const at = (utc: string) => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(utc)); };

it('shows the day before 20:00 Warsaw time, with food and sales', () => {
  at('2026-12-13T11:00:00Z');
  render(<DashboardDzisView {...props} />);
  expect(screen.getByRole('heading', { name: 'Dziś' })).toBeInTheDocument();
  expect(screen.getByText('Food log')).toBeInTheDocument();
  expect(screen.getByText('Sales')).toBeInTheDocument();
  expect(screen.getAllByText('Daily tasks')).toHaveLength(1);
});

it('turns into the evening on its own, keeping food and one task list', () => {
  at('2026-12-13T20:00:00Z');
  render(<DashboardDzisView {...props} />);
  expect(screen.getByRole('heading', { name: 'Wieczór' })).toBeInTheDocument();
  expect(screen.getByText('Evening panel')).toBeInTheDocument();
  expect(screen.getByText('Food log')).toBeInTheDocument();
  expect(screen.queryByText('Sales')).not.toBeInTheDocument();
  expect(screen.getAllByText('Daily tasks')).toHaveLength(1);
});

it('keeps a path back to editing after all cards are hidden and blocks overwrite after a failed read', () => {
  const layout = parseTodayLayout(null);
  layout.sections.forEach(section => { section.visible = false; });
  const { rerender } = render(<DashboardDzisView {...props} layout={layout} />);
  expect(screen.getByRole('button', { name: 'Edytuj układ Dziś' })).toBeEnabled();
    rerender(<DashboardDzisView {...props} layoutError />);
  expect(screen.getByRole('button', { name: 'Edytuj układ Dziś' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Ponów odczyt układu' })).toBeEnabled();
});
