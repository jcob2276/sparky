import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import DesktopMemory from './DesktopMemory';
import { decideRecommendation } from '../../../lib/recommendationsApi';

vi.mock('../../../lib/recommendationsApi', () => ({ decideRecommendation: vi.fn().mockResolvedValue(undefined) }));
vi.mock('./hooks/useGeneralViewData', () => ({
  useGeneralViewData: () => ({
    patterns: [], loading: false, isError: false, refetch: vi.fn(),
    recommendations: [{ id: 'r1', recommendation_text: 'Idź spać przed 23', status: 'pending', decision_status: 'proposed', created_at: '2026-12-13T08:00:00Z', evaluation_window_days: 7 }],
  }),
}));

describe('DesktopMemory', () => {
  it('lets the user accept a proposal', () => {
    render(<DesktopMemory userId="u1">reszta</DesktopMemory>);
    fireEvent.click(screen.getByRole('button', { name: 'Biorę to' }));
    expect(decideRecommendation).toHaveBeenCalledWith('r1', 'accepted');
  });
});
