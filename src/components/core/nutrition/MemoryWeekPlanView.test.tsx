import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { PlannedDay } from '@vanguard/domain';
import MemoryWeekPlanView from './MemoryWeekPlanView';

vi.mock('../../biometrics/nutrition/useMealPhoto', () => ({
  useDishPhoto: () => ({ photoUrl: 'https://example.test/skyr.jpg', attribution: 'Zdjęcie testowe', loading: false }),
}));

const meal = (slot: PlannedDay['meals'][number]['slot'], name: string, id: string): PlannedDay['meals'][number] => ({
  memoryId: id, slot, name, factor: 1,
  items: [{ name: 'Skyr', grams: 200, kcal: 120, protein: 20, carbs: 8, fat: 0.2 }],
  kcal: 410, protein: 49, carbs: 30, fat: 8,
});

const plan: PlannedDay[] = [
  { meals: [meal('breakfast', 'Skyr pitny', 'a'), meal('lunch', 'Makaron', 'b')], kcal: 1733, protein: 166, carbs: 180, fat: 40 },
  { meals: [meal('breakfast', 'Skyr pitny', 'a')], kcal: 410, protein: 49, carbs: 30, fat: 8 },
];

describe('MemoryWeekPlanView', () => {
  it('shows the week as day cards and opens a meal with its ingredients', () => {
    render(<MemoryWeekPlanView target={{ kcal: 2250, protein: 170, fat: 50, carbs: 280 }} plan={plan} loading={false} onReshuffle={vi.fn()} onAiPlan={vi.fn()} />);
    expect(screen.getByText(/170 g białka · 2\s?250 kcal dziennie/)).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('dania')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('posiłki')).toBeInTheDocument();
    expect(screen.getByText(/1 danie wraca/)).toHaveTextContent('Skyr pitny, 2 razy');
    expect(screen.getAllByText('×2 w tym tygodniu')).toHaveLength(2);

    fireEvent.click(screen.getAllByRole('button', { name: 'Skyr pitny' })[0]);
    expect(screen.getByRole('heading', { name: 'Skyr pitny' })).toBeInTheDocument();
    expect(screen.getByText('49 g białka')).toBeInTheDocument();
    expect(screen.getByText('Dziś · Śniadanie')).toBeInTheDocument();
    expect(screen.getByText('Skyr')).toBeInTheDocument();
    expect(screen.getByText('200 g')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Przelosuj' })).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Skyr pitny' })).toHaveAttribute('src', 'https://example.test/skyr.jpg');
  });

  it('pokazuje własne zdjęcie, czas i propozycję przygotowania', () => {
    render(
      <MemoryWeekPlanView
        target={{ kcal: 2250, protein: 170, fat: 50, carbs: 280 }}
        plan={plan}
        loading={false}
        ownPhotoByMealId={{ a: 'https://example.test/own.jpg' }}
        prepByMealId={{ a: { prepMinutes: 5, steps: ['Wymieszaj skyr.'] } }}
        prepState="ready"
        onReshuffle={vi.fn()}
        onAiPlan={vi.fn()}
      />,
    );
    expect(screen.getAllByText(/5 min/)).toHaveLength(2);
    fireEvent.click(screen.getAllByRole('button', { name: 'Skyr pitny' })[0]);
    expect(screen.getByRole('img', { name: 'Skyr pitny' })).toHaveAttribute('src', 'https://example.test/own.jpg');
    expect(screen.getByRole('heading', { name: 'Propozycja przygotowania' })).toBeInTheDocument();
    expect(screen.getByText('Wymieszaj skyr.')).toBeInTheDocument();
    expect(screen.getByText('To propozycja z Twoich składników, nie zapis spożycia.')).toBeInTheDocument();
  });
});
