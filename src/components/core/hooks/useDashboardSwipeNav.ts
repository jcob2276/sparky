import { useCallback, useRef } from 'react';
import { rubberBand, shouldBlockSwipeNav, shouldCommitGesture } from '../../../lib/motion/iosMotion';

interface UseDashboardSwipeNavProps {
  view: string;
  navigateTo: (newView: string) => void;
  tabOrder: string[];
}

export function useDashboardSwipeNav({
  view,
  navigateTo,
  tabOrder,
}: UseDashboardSwipeNavProps) {
  const swipeStart = useRef<{
    x: number;
    y: number;
    t: number;
    lastX: number;
    lastT: number;
    velocity: number;
    target: EventTarget | null;
    blocksNavigation: boolean;
    axis?: 'x' | 'y';
  } | null>(null);

  const handleMainTouchStart = useCallback((e: React.TouchEvent<HTMLElement>) => {
    const touch = e.touches[0];
    if (!touch || e.touches.length !== 1) {
      swipeStart.current = null;
      delete e.currentTarget.dataset.tabSwiping;
      e.currentTarget.style.removeProperty('--dashboard-swipe-x');
      return;
    }
    swipeStart.current = {
      x: touch.clientX,
      y: touch.clientY,
      t: Date.now(),
      lastX: touch.clientX,
      lastT: Date.now(),
      velocity: 0,
      target: e.target,
      blocksNavigation: false,
    };
  }, []);

  const handleMainTouchMove = useCallback((e: React.TouchEvent<HTMLElement>) => {
    const start = swipeStart.current;
    const touch = e.touches[0];
    if (!start || !touch || start.blocksNavigation) return;
    const deltaX = touch.clientX - start.x;
    const deltaY = touch.clientY - start.y;
    if (!start.axis && Math.max(Math.abs(deltaX), Math.abs(deltaY)) > 16) {
      const isX = Math.abs(deltaX) > Math.abs(deltaY) * 1.75;
      start.axis = isX ? 'x' : 'y';
      if (isX && shouldBlockSwipeNav(start.target)) {
        start.blocksNavigation = true;
        return;
      }
    }
    if (start.axis !== 'x') return;

    const index = tabOrder.indexOf(view);
    if (index === -1) return;
    const beyondEdge = (index === 0 && deltaX > 0) ||
      (index === tabOrder.length - 1 && deltaX < 0);
    const now = Date.now();
    const offset = rubberBand(deltaX, beyondEdge ? 36 : 78);
    e.currentTarget.dataset.tabSwiping = '';
    e.currentTarget.style.setProperty('--dashboard-swipe-x', `${offset}px`);
    start.velocity = ((touch.clientX - start.lastX) / Math.max(8, now - start.lastT)) * 1_000;
    start.lastX = touch.clientX;
    start.lastT = now;
  }, [tabOrder, view]);

  const handleMainTouchEnd = useCallback((e: React.TouchEvent) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start || start.blocksNavigation || start.axis !== 'x') return;

    const touch = e.changedTouches[0];
    const element = e.currentTarget as HTMLElement;

    delete element.dataset.tabSwiping;
    element.style.removeProperty('--dashboard-swipe-x');
    if (!touch) return;

    const deltaX = touch.clientX - start.x;
    const deltaY = touch.clientY - start.y;
    const deltaT = Date.now() - start.t;
    const velocityX = Date.now() - start.lastT < 90 && start.velocity * deltaX > 0 ? start.velocity : 0;

    const isHorizontalEnough = Math.abs(deltaX) > Math.abs(deltaY) * 1.75;
    const isFastEnough = deltaT < 650;
    const commits = shouldCommitGesture({
      distance: deltaX,
      velocity: velocityX,
      dimension: element.clientWidth || window.innerWidth,
      distanceRatio: 0.25,
      velocityThreshold: 550,
    });

    if (!isHorizontalEnough || !commits || !isFastEnough) return;

    const idx = tabOrder.indexOf(view);
    if (idx === -1) return;
    const nextIdx = deltaX < 0 ? idx + 1 : idx - 1;
    if (nextIdx < 0 || nextIdx >= tabOrder.length) return;
    navigateTo(tabOrder[nextIdx]);
  }, [view, navigateTo, tabOrder]);

  const handleMainTouchCancel = useCallback((e: React.TouchEvent<HTMLElement>) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (start?.axis === 'x') {
      delete e.currentTarget.dataset.tabSwiping;
      e.currentTarget.style.removeProperty('--dashboard-swipe-x');
    }
  }, []);

  return {
    handleMainTouchStart,
    handleMainTouchMove,
    handleMainTouchEnd,
    handleMainTouchCancel,
  };
}
