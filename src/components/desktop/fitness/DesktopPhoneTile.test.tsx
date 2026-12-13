import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DesktopPhoneTile from './DesktopPhoneTile';

const row = (date: string, total_minutes: number) => ({ date, total_minutes, late_night_minutes: 0 });

describe('DesktopPhoneTile', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-13T18:00:00Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('pomija niepełny dzisiejszy wpis i pokazuje wczoraj', () => {
    render(<DesktopPhoneTile phoneUsage={[row('2026-12-12', 256), row('2026-12-13', 28)]} />);
    expect(screen.getByText('4h 16m')).toBeInTheDocument();
    expect(screen.getByText(/Telefon · wczoraj/)).toBeInTheDocument();
  });

  it('dla starszego wpisu pokazuje jego datę', () => {
    render(<DesktopPhoneTile phoneUsage={[row('2026-12-03', 60)]} />);
    expect(screen.getByText(/Telefon · 3\.12/)).toBeInTheDocument();
  });
});
