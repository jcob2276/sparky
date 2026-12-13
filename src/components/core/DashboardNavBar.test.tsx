// @vitest-environment happy-dom
import { fireEvent, render, screen } from '@testing-library/react';
import { CalendarDays, House, Sparkles } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';
import { DashboardNavBar } from './DashboardNavBar';

describe('DashboardNavBar Functional iOS contract', () => {
  it('exposes a floating navigation layer and the current destination', () => {
    render(
      <DashboardNavBar
        view="dzis"
        navigateTo={() => undefined}
        urgentTodoCount={0}
        navItems={[
          { id: 'dzis', icon: House, label: 'Dzisiaj' },
          { id: 'plan', icon: CalendarDays, label: 'Plan' },
        ]}
      />,
    );

    // Szklana pigułka z zakładkami; przycisk plus stoi obok niej.
    const navigation = screen.getByRole('navigation', { name: 'Główna nawigacja' }).firstElementChild as HTMLElement;
    expect(navigation).toHaveAttribute('data-material', 'floating');
    expect(navigation).toHaveClass('ui-floating-nav');
    expect(screen.getByRole('button', { name: 'Dzisiaj' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('button', { name: 'Plan' })).not.toHaveAttribute('aria-current');
  });

  function setupGesture() {
    const navigateTo = vi.fn();
    const onFastCaptureToggle = vi.fn();
    render(
      <DashboardNavBar
        view="dzis"
        navigateTo={navigateTo}
        urgentTodoCount={0}
        navItems={[
          { id: 'dzis', icon: House, label: 'Dziś' },
          { id: 'tydzien', icon: CalendarDays, label: 'Tydzień' },
          { id: 'historia', icon: Sparkles, label: 'Kronika' },
        ]}
        onFastCaptureToggle={onFastCaptureToggle}
      />,
    );

    const navigation = screen.getByRole('navigation').firstElementChild as HTMLElement;
    const [today, week, chronicle, plus] = screen.getAllByRole('button');
    vi.spyOn(navigation, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 320, 56));
    [today, week, chronicle].forEach((tab, index) => {
      Object.defineProperties(tab, {
        offsetLeft: { value: 6 + index * 77 },
        offsetWidth: { value: 77 },
        setPointerCapture: { value: vi.fn() },
      });
      vi.spyOn(tab, 'getBoundingClientRect').mockReturnValue(new DOMRect(6 + index * 77, 6, 77, 44));
    });
    const pointer = { pointerId: 1, isPrimary: true, button: 0, clientY: 28 };
    const start = () => fireEvent.pointerDown(today, { ...pointer, clientX: 44 });
    return { navigateTo, onFastCaptureToggle, navigation, today, week, chronicle, plus, pointer, start };
  }

  it('previews the next tab without navigating and commits only on release', () => {
    const { navigateTo, navigation, today, week, pointer, start } = setupGesture();
    start();
    expect(navigation).not.toHaveAttribute('data-glass-dragging');
    expect(navigation.style.getPropertyValue('--glass-x')).toBe('');
    fireEvent.pointerMove(today, { ...pointer, clientX: 121 });
    expect(week).toHaveAttribute('data-glass-preview');
    expect(navigation).toHaveAttribute('data-glass-dragging');
    expect(today).toHaveAttribute('aria-current', 'page');
    expect(navigateTo).not.toHaveBeenCalled();

    fireEvent.pointerUp(today, { ...pointer, clientX: 198 });
    fireEvent.click(today, { detail: 1 });
    expect(navigateTo).toHaveBeenCalledExactlyOnceWith('historia');
    expect(navigation).not.toHaveAttribute('data-glass-dragging');
  });

  it('cancels interrupted drags and never triggers plus from a drag', () => {
    const { navigateTo, onFastCaptureToggle, navigation, today, week, plus, pointer, start } = setupGesture();
    start();
    fireEvent.pointerMove(today, { ...pointer, clientX: 121 });
    fireEvent.pointerCancel(today, pointer);
    expect(navigation).not.toHaveAttribute('data-glass-dragging');
    expect(week).not.toHaveAttribute('data-glass-preview');

    start();
    fireEvent.pointerMove(today, { ...pointer, clientX: 282 });
    fireEvent.pointerUp(today, { ...pointer, clientX: 282 });
    expect(navigateTo).toHaveBeenCalledExactlyOnceWith('historia');
    // Plus stoi poza przeciąganą pigułką, więc gest po zakładkach go nie dotyka.
    expect(navigation).not.toContainElement(plus);
    expect(onFastCaptureToggle).not.toHaveBeenCalled();

    fireEvent.pointerDown(plus, { ...pointer, clientX: 282 });
    fireEvent.click(plus, { detail: 1 });
    expect(onFastCaptureToggle).toHaveBeenCalledOnce();
    fireEvent.click(week);
    expect(navigateTo).toHaveBeenLastCalledWith('tydzien');
  });
  it('leaves the glass at rest until a tap on another tab commits', () => {
    const { navigateTo, navigation, week, pointer } = setupGesture();
    fireEvent.pointerDown(week, { ...pointer, clientX: 121 });
    fireEvent.pointerMove(week, { ...pointer, clientX: 124 });
    expect(navigation).not.toHaveAttribute('data-glass-dragging');
    expect(navigation.style.getPropertyValue('--glass-x')).toBe('');
    expect(navigation.style.getPropertyValue('--glass-lift')).toBe('');
    expect(navigateTo).not.toHaveBeenCalled();

    fireEvent.pointerUp(week, { ...pointer, clientX: 124 });
    fireEvent.click(week, { detail: 1 });
    expect(navigateTo).toHaveBeenCalledExactlyOnceWith('tydzien');
  });

  it('continues tracking when the finger leaves the bar vertically', () => {
    const { navigateTo, today, week, pointer, start } = setupGesture();
    start();
    fireEvent.pointerUp(today, { ...pointer, clientX: 45 });
    fireEvent.click(today, { detail: 1 });
    expect(navigateTo).toHaveBeenCalledExactlyOnceWith('dzis');

    start();
    fireEvent.pointerMove(today, { ...pointer, clientX: 45, clientY: -100 });
    fireEvent.pointerMove(today, { ...pointer, clientX: 121, clientY: -100 });
    expect(week).toHaveAttribute('data-glass-preview');
    expect(navigateTo).toHaveBeenCalledOnce();
    fireEvent.pointerUp(today, { ...pointer, clientX: 121, clientY: -100 });
    fireEvent.click(today, { detail: 1 });
    expect(navigateTo).toHaveBeenCalledTimes(2);
    expect(navigateTo).toHaveBeenLastCalledWith('tydzien');
  });
});
