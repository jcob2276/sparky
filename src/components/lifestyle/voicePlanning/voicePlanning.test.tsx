import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import VoicePlanSlotsPreview from './VoicePlanSlotsPreview';
import type { PlanSlotItem } from '../../../lib/voicePlanningApi';
import * as morningPlanApi from '../../../lib/morningPlanApi';

describe('VoicePlanSlotsPreview', () => {
  const sampleSlots: PlanSlotItem[] = [
    { slot: 1, category: 'cialo', title: 'Trening siłowy góra' },
    { slot: 2, category: 'duch', title: 'Medytacja 15 min' },
    { slot: 3, category: 'konto', title: 'Wdrożenie modułu w Sparky' },
    { slot: 4, category: 'general', title: '' },
    { slot: 5, category: 'general', title: '' },
  ];

  it('renders all 5 category badges and filled titles', () => {
    render(
      <VoicePlanSlotsPreview
        slots={sampleSlots}
        onClearSlot={vi.fn()}
        onEditSlot={vi.fn()}
      />
    );

    expect(screen.getByText('Ciało')).toBeInTheDocument();
    expect(screen.getByText('Duch')).toBeInTheDocument();
    expect(screen.getByText('Konto')).toBeInTheDocument();
    expect(screen.getByText('Ruch 4')).toBeInTheDocument();
    expect(screen.getByText('Ruch 5')).toBeInTheDocument();

    expect(screen.getByText('Trening siłowy góra')).toBeInTheDocument();
    expect(screen.getByText('Medytacja 15 min')).toBeInTheDocument();
    expect(screen.getByText('Wdrożenie modułu w Sparky')).toBeInTheDocument();
    expect(screen.getByText('3/5')).toBeInTheDocument();
  });
});
