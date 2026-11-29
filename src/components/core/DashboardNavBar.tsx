import { createPortal } from 'react-dom';
import Button from '../ui/Button';
import { Plus } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Badge from '../ui/Badge';
import { useHaptics } from '../../hooks/useHaptics';

interface NavItem {
  id: string;
  icon: LucideIcon;
  label: string;
}

interface DashboardNavBarProps {
  view: string;
  navigateTo: (dest: string) => void;
  urgentTodoCount: number;
  navItems: NavItem[];
  tabOrder: string[];
  fastCaptureActive?: boolean;
  onFastCaptureToggle?: () => void;
  hidden?: boolean;
}

export function DashboardNavBar({
  view,
  navigateTo,
  urgentTodoCount,
  navItems,
  tabOrder: _tabOrder,
  fastCaptureActive,
  onFastCaptureToggle,
  hidden = false,
}: DashboardNavBarProps) {
  const haptics = useHaptics();

  // Pill geometry — computed once per render, zero DOM reads.
  // All items use flex-1 so each slot = 100% / totalItems.
  // translateX(pillIndex * 100%) slides the pill between slots — GPU compositor only.
  const totalItems = navItems.length + (onFastCaptureToggle ? 1 : 0);
  const activeNavIndex = navItems.findIndex((item) => item.id === view);
  const isFastCaptureActive = Boolean(fastCaptureActive && onFastCaptureToggle);
  const pillIndex = isFastCaptureActive ? navItems.length : Math.max(0, activeNavIndex);
  const pillVisible = activeNavIndex >= 0 || isFastCaptureActive;
  const pillIsFastCapture = isFastCaptureActive;

  const navContent = (
    <nav
      aria-label="Główna nawigacja"
      data-material="floating"
      className={`ui-floating-nav fixed inset-x-0 z-[var(--z-modal)] mx-auto flex w-[94%] max-w-[380px] items-center justify-between p-1.5 transition-opacity duration-[var(--motion-fast)] ease-[var(--ease-out)] md:hidden ${
        hidden ? 'pointer-events-none opacity-0' : 'pointer-events-auto opacity-100'
      }`}
      style={{ bottom: 'max(14px, env(safe-area-inset-bottom))' }}
    >
      {/* Sliding pill — single element, positioned by transform only.
          No getBoundingClientRect, no FLIP, no Framer Layout Animation.
          translate runs on GPU compositor thread at all times. */}
      <span
        aria-hidden="true"
        className={`ui-nav-pill pointer-events-none absolute inset-y-1.5 left-0 rounded-full ${
          pillIsFastCapture ? 'ui-nav-pill--capture' : ''
        } ${pillVisible ? 'opacity-100' : 'opacity-0'}`}
        style={{
          width: `${100 / totalItems}%`,
          transform: `translateX(${pillIndex * 100}%)`,
          willChange: 'transform',
        }}
      />

      {navItems.map((item) => {
        const isActive = view === item.id && !isFastCaptureActive;
        return (
          <Button
            key={item.id}
            variant="ghost"
            aria-current={isActive ? 'page' : undefined}
            onClick={() => {
              if (!isActive) haptics.selection();
              navigateTo(item.id);
            }}
            className={`relative z-10 flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-1.5 px-0 min-w-0 h-auto transition-[transform,color] duration-[var(--motion-fast)] ease-[var(--ease-out)] active:scale-95 hover:bg-transparent ${
              isActive ? 'text-text-primary' : 'text-text-muted hover:text-text-primary'
            }`}
          >
            <div className="relative">
              <item.icon
                size={20}
                strokeWidth={isActive ? 2.2 : 1.8}
                className={`ui-nav-item-icon ${
                  isActive ? 'scale-110 text-primary' : 'scale-100 opacity-70'
                }`}
              />
              {item.id === 'dzis' && urgentTodoCount > 0 && (
                <span className="absolute -top-1 -right-1.5 shadow-sm">
                  <Badge count={urgentTodoCount} color="var(--color-danger)" />
                </span>
              )}
            </div>
            <span className={`text-2xs tracking-tight ${isActive ? 'font-bold' : 'font-medium'}`}>{item.label}</span>
          </Button>
        );
      })}

      {onFastCaptureToggle && (
        <Button
          variant="ghost"
          aria-expanded={fastCaptureActive}
          aria-label="Szybkie akcje"
          onClick={() => {
            haptics.selection();
            onFastCaptureToggle();
          }}
          className="relative z-10 flex flex-1 flex-col items-center justify-center rounded-full py-1 px-0 min-w-[44px] h-auto transition-[transform,color] duration-[var(--motion-fast)] ease-[var(--ease-out)] active:scale-90 hover:bg-transparent"
        >
          <div
            className={`relative flex h-10 w-10 items-center justify-center rounded-full transition-all duration-[var(--motion-fast)] ease-[var(--ease-out)] shadow-sm ${
              fastCaptureActive
                ? 'bg-text-primary text-surface rotate-45 scale-105 shadow-md'
                : 'bg-text-primary/10 hover:bg-text-primary/15 text-text-primary border border-border/80'
            }`}
          >
            <Plus
              size={20}
              strokeWidth={2.4}
              className="transition-transform duration-[var(--motion-fast)] ease-[var(--ease-out)]"
            />
          </div>
        </Button>
      )}
    </nav>
  );

  if (typeof document === 'undefined') {
    return navContent;
  }

  return createPortal(navContent, document.body);
}
