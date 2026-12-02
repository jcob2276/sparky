import { useEffect, useRef, type HTMLAttributes, type PointerEvent } from 'react';

export function useDashboardNavGesture(
  disabled: boolean,
  activeTab: string,
  selectTab: (id: string) => void,
): HTMLAttributes<HTMLElement> {
  const gesture = useRef<{
    pointerId: number;
    source: HTMLButtonElement;
    startX: number;
    startY: number;
    lastX: number;
    lastTime: number;
    dragged: boolean;
    tabs: HTMLButtonElement[];
  } | null>(null);
  const suppressClick = useRef(false);
  const relaxTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(relaxTimer.current), []);

  function startGesture(event: PointerEvent<HTMLElement>) {
    if (!event.isPrimary || event.button !== 0 || gesture.current) return;
    suppressClick.current = false;
    const target = event.target instanceof Element ? event.target.closest('button[data-nav-tab]') : null;
    if (!(target instanceof HTMLButtonElement) || disabled) return;
    const nav = event.currentTarget;
    gesture.current = {
      pointerId: event.pointerId,
      source: target,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      dragged: false,
      tabs: [...nav.querySelectorAll<HTMLButtonElement>('button[data-nav-tab]')],
    };
    target.setPointerCapture(event.pointerId);
    nav.dataset.glassHeld = '';
    nav.style.setProperty('--glass-x', `${target.offsetLeft - gesture.current.tabs[0].offsetLeft}px`);
  }

  function moveGesture(event: PointerEvent<HTMLElement>) {
    const drag = gesture.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = Math.abs(event.clientX - drag.startX);
    const dy = Math.abs(event.clientY - drag.startY);
    if (!drag.dragged && dy > 9 && dy > dx) {
      endGesture(event);
      return;
    }
    if (!drag.dragged && dx < 8) return;
    drag.dragged = true;
    const nav = event.currentTarget;
    const first = drag.tabs[0];
    const last = drag.tabs[drag.tabs.length - 1];
    const origin = first.offsetLeft;
    const center = event.clientX - nav.getBoundingClientRect().left;
    const x = Math.max(0, Math.min(last.offsetLeft - origin, center - origin - first.offsetWidth / 2));
    const flow = Math.max(-1, Math.min(1, (event.clientX - drag.lastX) / Math.max(8, event.timeStamp - drag.lastTime)));
    drag.lastX = event.clientX;
    drag.lastTime = event.timeStamp;
    nav.dataset.glassDragging = '';
    const speed = Math.abs(flow);
    nav.style.setProperty('--glass-x', `${x - flow * 9}px`);
    nav.style.setProperty('--glass-stretch', String(1.13 + .34 * speed));
    nav.style.setProperty('--glass-lift', String(1.19 - .17 * speed));
    nav.style.setProperty('--glass-sheen', `${46 + 32 * flow}%`);
    nav.style.setProperty('--glass-leading', `${50 + 16 * flow}%`);
    window.clearTimeout(relaxTimer.current);
    relaxTimer.current = window.setTimeout(() => {
      nav.style.setProperty('--glass-x', `${x}px`);
      nav.style.setProperty('--glass-stretch', '1.13');
      nav.style.removeProperty('--glass-lift');
      nav.style.removeProperty('--glass-sheen');
      nav.style.removeProperty('--glass-leading');
    }, 75);
    drag.tabs.forEach(tab => tab.toggleAttribute('data-glass-preview', center >= tab.offsetLeft && center < tab.offsetLeft + tab.offsetWidth));
  }

  function endGesture(event: PointerEvent<HTMLElement>) {
    const drag = gesture.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    gesture.current = null;
    window.clearTimeout(relaxTimer.current);
    const bounds = drag.source.getBoundingClientRect();
    const releasedOnSource = event.clientX >= bounds.left && event.clientX < bounds.right
      && event.clientY >= bounds.top && event.clientY <= bounds.bottom;
    suppressClick.current = drag.dragged || event.type !== 'pointerup' || !releasedOnSource;
    const nav = event.currentTarget;
    delete nav.dataset.glassHeld;
    delete nav.dataset.glassDragging;
    nav.style.removeProperty('--glass-x');
    nav.style.removeProperty('--glass-stretch');
    nav.style.removeProperty('--glass-lift');
    nav.style.removeProperty('--glass-sheen');
    nav.style.removeProperty('--glass-leading');
    drag.tabs.forEach(tab => tab.removeAttribute('data-glass-preview'));
    if (!drag.dragged || event.type !== 'pointerup' || disabled) return;
    const navBounds = nav.getBoundingClientRect();
    if (event.clientY < navBounds.top - 18 || event.clientY > navBounds.bottom + 18) return;
    const destination = drag.tabs.find(tab => {
      const bounds = tab.getBoundingClientRect();
      return event.clientX >= bounds.left && event.clientX < bounds.right;
    })?.dataset.navTab;
    if (destination && destination !== activeTab) selectTab(destination);
  }

  return {
    onPointerDown: startGesture,
    onPointerMove: moveGesture,
    onPointerUp: endGesture,
    onPointerCancel: endGesture,
    onLostPointerCapture: endGesture,
    onContextMenu: event => {
      if (gesture.current) event.preventDefault();
    },
    onClickCapture: event => {
      if (suppressClick.current && event.detail > 0) {
        event.preventDefault();
        event.stopPropagation();
      }
    },
  };
}
