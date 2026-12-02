// @vitest-environment happy-dom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import DayCompletenessChips from './DayCompletenessChips';

describe('DayCompletenessChips', () => {
  it('marks the day complete or partial and unmarks by tapping the chosen option again', () => {
    const onChange = vi.fn();
    const { rerender } = render(<DayCompletenessChips status="unknown" saving={false} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Pełny' }));
    expect(onChange).toHaveBeenLastCalledWith('complete');
    fireEvent.click(screen.getByRole('button', { name: 'Niepełny' }));
    expect(onChange).toHaveBeenLastCalledWith('partial');
    rerender(<DayCompletenessChips status="complete" saving={false} onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Pełny' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Pełny' }));
    expect(onChange).toHaveBeenLastCalledWith('unknown');
  });

  it('is disabled while saving', () => {
    render(<DayCompletenessChips status="unknown" saving onChange={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Pełny' })).toBeDisabled();
  });
});
