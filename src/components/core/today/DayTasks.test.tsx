import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import DayTasks from './DayTasks';

vi.mock('../../lifestyle/PowerList', () => ({ default: () => <p>układanie dnia</p> }));

describe('pięć zadań bez planu', () => {
  it('pokazuje puste miejsca, a dotknięcie otwiera układanie', () => {
    render(<DayTasks userId="u1" plan={{ todayWin: null }} evening={false} />);
    expect(screen.getAllByRole('button', { name: /Ułóż plan dnia/ })).toHaveLength(5);
    expect(screen.queryByText('układanie dnia')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /zadanie 1, Ciało/ }));
    expect(screen.getByText('układanie dnia')).toBeInTheDocument();
  });
});
