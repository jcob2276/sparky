import { afterEach, describe, expect, it, vi } from 'vitest';
import { fadeOutMenu, markChosenMenuItem } from './macMenu';

function menu() {
  const panel = document.createElement('div');
  panel.setAttribute('role', 'menu');
  panel.innerHTML = '<button id="a"><span>Usuń</span></button>';
  document.body.appendChild(panel);
  return panel;
}

const ghost = () => document.querySelector('.mac-menu-ghost');

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

describe('menu w stylu macOS', () => {
  it('zostawia na chwilę martwą kopię z zaznaczoną pozycją', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const panel = menu();
    markChosenMenuItem({ target: panel.querySelector('span')! });
    fadeOutMenu(panel);
    panel.remove();
    await Promise.resolve();

    expect(ghost()?.getAttribute('aria-hidden')).toBe('true');
    expect(ghost()?.hasAttribute('role')).toBe(false);
    expect(ghost()?.querySelector('[data-chosen]')).not.toBeNull();
    expect(ghost()?.querySelector('[id]')).toBeNull();
    vi.advanceTimersByTime(300);
    expect(ghost()).toBeNull();
  });

  it('nie tworzy kopii, gdy menu zostaje na ekranie', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    fadeOutMenu(menu());
    await Promise.resolve();
    expect(ghost()).toBeNull();
  });

  it('szanuje ograniczenie ruchu', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const panel = menu();
    fadeOutMenu(panel);
    panel.remove();
    await Promise.resolve();
    expect(ghost()).toBeNull();
  });
});
