// @vitest-environment happy-dom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import LiveExerciseMenu from './LiveExerciseMenu';

const base = { canPlates: false, onClose: vi.fn(), onWarmup: vi.fn(), onPlates: vi.fn(), onRemoveSet: vi.fn(), onRemove: vi.fn() };

describe('LiveExerciseMenu', () => {
  it('offers one-tap swaps to saved alternatives and opens exercise settings', () => {
    const onSwapTo = vi.fn();
    const onOpenSettings = vi.fn();
    render(<LiveExerciseMenu {...base} onSwap={vi.fn()} alternatives={['Martwy ciąg rumuński']} onSwapTo={onSwapTo} onOpenSettings={onOpenSettings} />);
    fireEvent.click(screen.getByRole('menuitem', { name: /Zamień na: Martwy ciąg rumuński/ }));
    expect(onSwapTo).toHaveBeenCalledWith('Martwy ciąg rumuński');
    expect(screen.getByRole('menuitem', { name: /Zamień na inne/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('menuitem', { name: /Ustawienia ćwiczenia/ }));
    expect(onOpenSettings).toHaveBeenCalled();
  });

  it('keeps the plain swap label when there are no alternatives', () => {
    render(<LiveExerciseMenu {...base} onSwap={vi.fn()} />);
    expect(screen.getByRole('menuitem', { name: /Zamień ćwiczenie/ })).toBeTruthy();
  });
});
