/**
 * @component Dashboard
 * @role Root mobilnego SPA — 4 zakładki (Dziś/Tydzień/Projekty/Historia) + fast capture + nav + modale.
 * @composes DashboardDzisTab, DashboardTydzienTab, DashboardProjektyTab, DashboardHistoriaTab (lazy)
 * @folders context/ = DashboardContext | hooks/ = useDashboardState (wraps useDashboardData,
 *          useDashboardSwipeNav, useNudgeData, useStatsData) | morningPlan/, nutrition/, shutdown/, stats/ =
 *          rozbite pod-domeny konkretnych modali/kart (patrz ich pliki-huby: MorningPlanModal, NutritionCard,
 *          DailyShutdownModal, Stats)
 * @usedBy App.tsx (trasa "/")
 */
import { Pressable } from '../ui/ControlPrimitives';
import { TIMEZONE } from '../../lib/date';
import { Suspense, lazy, useMemo, useState, useCallback, useDeferredValue, useLayoutEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useSession } from '../../store/useStore';
import { Sun, Calendar, Sparkles, StickyNote, ListTodo, BookOpen, WalletCards, Bell, Dumbbell, Eye, GraduationCap, Settings, Utensils, Moon, ChefHat } from 'lucide-react';
import { dashboardKeys } from '../../lib/queryKeys';

import { ErrorBoundary } from './ErrorBoundary';
import { DashboardHeader } from './DashboardHeader';
import { DashboardNavBar } from './DashboardNavBar';
import { ScreenActionsContext } from './screen/screenActions';
import { summariesPaused } from '../../lib/devPause';
import { DashboardModals } from './DashboardModals';
import { DashboardFastCaptureMenu } from './DashboardFastCapture';
import VisionHeroCard from './VisionHeroCard';
import RealitySlideCard from './slide/RealitySlideCard';
import PowerList from '../lifestyle/PowerList';
import FoodQuickCapture from './nutrition/FoodQuickCapture';
const SearchModal = lazy(() => import('./SearchModal'));
import { useDashboardState } from './hooks/useDashboardState';
import { TAB_ORDER } from './hooks/dashboardViews';
import { useDashboardPrefetch } from './hooks/useDashboardPrefetch';
import Spinner from '../ui/Spinner';
import Skeleton from '../ui/Skeleton';
import { DashboardContext } from './context/DashboardContext';
import ReviewGate from '../review/ReviewGate';

const TrainingRoute   = lazy(() => import('../biometrics/TrainingRoute'));
const SaunaLoggerModal = lazy(() => import('../biometrics/SaunaLoggerModal'));
const Keep            = lazy(() => import('../notes/Keep'));
const Todo            = lazy(() => import('../todo/Todo'));
const LinksInbox      = lazy(() => import('../lifestyle/LinksInbox'));
const CalendarView    = lazy(() => import('../calendar/CalendarView'));
const TerminyPage     = lazy(() => import('../terminy/TerminyPage'));
const GrowthView      = lazy(() => import('../growth/GrowthView'));

import { DashboardDzisTab } from './DashboardDzisTab';

// Only the first tab ships in the entry chunk; the rest load on demand (and are prefetched when idle).
const DashboardTydzienTab = lazy(() => import('./DashboardTydzienTab').then((m) => ({ default: m.DashboardTydzienTab })));
const DashboardHistoriaTab = lazy(() => import('./DashboardHistoriaTab').then((m) => ({ default: m.DashboardHistoriaTab })));

function ViewFallback() {
  return (
    <Skeleton variant="block" className="min-h-[var(--ds-h-220px)]" />
  );
}

function isAfter20(): boolean {
  try {
    const h = parseInt(new Intl.DateTimeFormat('en-US', { timeZone: TIMEZONE, hour: 'numeric', hour12: false }).format(new Date()), 10);
    return h >= 20;
  } catch { return new Date().getHours() >= 20; }
}

function DashboardContent() {
  const session = useSession()!;
  const s = useDashboardState(session);
  const showSearch = useDeferredValue(s.showSearch);
  const queryClient = useQueryClient();
  const userId = session.user.id;
  useDashboardPrefetch(userId);

  const showLock = !s.todayWin && !summariesPaused;
  const tabContent = useRef<HTMLElement>(null);
  const previousView = useRef(s.view);
  useLayoutEffect(() => {
    const from = TAB_ORDER.indexOf(previousView.current);
    const to = TAB_ORDER.indexOf(s.view);
    previousView.current = s.view;
    const main = tabContent.current;
    if (!main) return;
    if (!showLock && from >= 0 && to >= 0 && from !== to) {
      main.dataset.tabDirection = to > from ? 'forward' : 'backward';
    } else {
      delete main.dataset.tabDirection;
    }
  }, [s.view, s.loading, showLock]);

  const [visitedTabs, setVisitedTabs] = useState<string[]>(() => [s.view]);
  if (TAB_ORDER.includes(s.view) && !visitedTabs.includes(s.view)) {
    setVisitedTabs(prev => [...prev, s.view]);
  }

  const handleOpenActionCenter = useCallback(() => {
    s.setActionCenterOpen(true);
  }, [s]);

  const fastCaptureItems = useMemo(() => [
    { id: 'training', label: 'Centrum aktywności', emoji: '🏋️', icon: Dumbbell, color: 'var(--color-warning)', action: () => s.navigate('/trening'), hint: 'Trening i aktywność' },
    { id: 'meal', label: 'Posiłek', emoji: '🥗', icon: Utensils, color: 'var(--color-success)', action: () => s.setShowQuickFoodEntry(true), hint: 'Szybki wpis jedzenia' },
    { id: 'shutdown', label: 'Domknij dzień', emoji: '🌙', icon: Moon, color: 'var(--color-primary)', action: () => s.setShowShutdown(true), hint: 'Rytuał wieczorny' },
  ], [s]);

  const workspaceTools = useMemo(() => [
    { label: 'Zadania', icon: ListTodo, action: () => s.navigate('/todo'), route: 'todo' },
    { label: 'Kalendarz', icon: Calendar, action: () => s.navigate('/kalendarz'), route: 'kalendarz' },
    { label: 'Notatki', icon: StickyNote, action: () => s.navigate('/keep'), route: 'keep' },
    { label: 'Przepisy', icon: ChefHat, action: () => s.navigate('/przepisy') },
    { label: 'Finanse', icon: WalletCards, action: () => s.navigate('/finanse'), route: 'finanse' },
    { label: 'Terminy', icon: Bell, action: () => s.navigate('/terminy'), route: 'terminy' },
    { label: 'Rozwój', icon: GraduationCap, action: () => s.navigate('/rozwoj'), route: 'rozwoj' },
    { label: 'Pocket', icon: BookOpen, action: () => s.navigate('/links'), route: 'links' },
    { label: 'Wzrok', icon: Eye, action: () => s.navigate('/optics') },
    { label: 'Ustawienia', icon: Settings, action: () => s.navigate('/settings'), route: 'settings' },
  ], [s]);

  // ── Full-screen route views ──
  if (s.view === 'keep') return <Suspense fallback={<ViewFallback />}><Keep onBack={s.goBack} onNavigateTo={dest => s.navigate('/' + dest)} /></Suspense>;
  if (s.view === 'todo') return <Suspense fallback={<ViewFallback />}><Todo onBack={() => { s.refreshNudge(); s.goBack(); }} onNavigateTo={dest => s.navigate('/' + dest)} /></Suspense>;
  if (s.view === 'links') return <Suspense fallback={<ViewFallback />}><LinksInbox onBack={s.goBack} onNavigateTo={dest => s.navigate('/' + dest)} /></Suspense>;
  if (s.view === 'kalendarz') return <Suspense fallback={<ViewFallback />}><CalendarView onBack={s.goBack} onSyncCalendar={s.startGoogleAuth} onResyncCalendar={s.syncCalendar} isSyncing={s.isSyncing} onNavigateTo={dest => s.navigate('/' + dest)} /></Suspense>;
  if (s.view === 'terminy') return <Suspense fallback={<ViewFallback />}><TerminyPage onBack={s.goBack} onNavigateTo={dest => s.navigate('/' + dest)} /></Suspense>;
  if (s.view === 'rozwoj') return <Suspense fallback={<ViewFallback />}><GrowthView session={session} onBack={s.goBack} onNavigateTo={dest => s.navigate('/' + dest)} /></Suspense>;
  if (s.view === 'sauna') return (
    <div className="animate-ios-modal flex-1 flex flex-col min-h-screen">
      <Suspense fallback={<ViewFallback />}><SaunaLoggerModal onSaved={() => { s.refresh(); s.setWorkoutKey(k => k + 1); s.navigate('/dzis'); }} onBack={() => { s.refresh(); s.navigate('/dzis'); }} /></Suspense>
    </div>
  );
  if (s.view === 'trening') return (
    <div className="animate-ios-modal flex-1 flex flex-col min-h-screen">
      <Suspense fallback={<ViewFallback />}><TrainingRoute initial={s.workoutInitial} onSaved={() => { s.refresh(); s.setWorkoutKey(k => k + 1); s.navigate('/dzis'); }} onBack={() => { s.setWorkoutInitial(null); s.refresh(); s.navigate('/dzis'); }} /></Suspense>
    </div>
  );

  if (s.loading) return (
    <div className="min-h-screen bg-scrim flex items-center justify-center">
      <div className="relative h-16 w-16">
        <div className="absolute inset-0 rounded-full border-4 border-primary/20" />
        <Spinner size="lg" />
      </div>
    </div>
  );

  const navItems = [
    { id: 'dzis', icon: Sun, label: 'Dziś' },
    { id: 'tydzien', icon: Calendar, label: 'Tydzień' },
    { id: 'historia', icon: Sparkles, label: 'Kronika' },
  ];

  return (
    <DashboardContext.Provider value={s}>
    <ScreenActionsContext.Provider value={{ onSearch: () => s.setShowSearch(true), theme: s.theme, onToggleTheme: s.toggleTheme }}>
      <div className="min-h-screen bg-background text-text-primary selection:bg-primary/10 font-sans transition-colors duration-[var(--motion-slow)]">
        <div className="mx-auto flex min-h-screen w-full max-w-md flex-col overflow-x-hidden border-x border-border-custom bg-background shadow-sm md:max-w-none md:border-0 md:shadow-none" style={{ paddingBottom: showLock ? 'var(--dashboard-padding-locked)' : 'var(--dashboard-padding-navigation)' }}>
          <DashboardHeader
            userId={userId}
            unreadCount={s.pendingActionCount}
            onAvatarLongPress={() => s.setActionCenterOpen(true)}
            onAvatarClick={() => s.navigate('/settings')}
            theme={s.theme}
            toggleTheme={s.toggleTheme}
            showLock={showLock}
            view={s.view}
            onShortcutClick={dest => s.navigate('/' + dest)}
            onSearchClick={() => s.setShowSearch(true)}
            staleNoteCount={s.staleNoteCount}
            handleLogoPressStart={s.handleLogoPressStart}
            handleLogoPressEnd={s.handleLogoPressEnd}
            navItems={navItems}
            onNavigate={s.navigateTo}
            fastCaptureActive={s.showFastCapture}
            onFastCaptureToggle={() => s.setShowFastCapture(open => !open)}
            screensHaveOwnHeader={!showLock && ['dzis', 'tydzien', 'historia'].includes(s.view)}
          />

          <main
            ref={tabContent}
            className="dashboard-tab-content flex-1 overflow-y-auto touch-pan-y"
            onTouchStart={showLock ? undefined : s.handleMainTouchStart}
            onTouchMove={showLock ? undefined : s.handleMainTouchMove}
            onTouchEnd={showLock ? undefined : s.handleMainTouchEnd}
            onTouchCancel={showLock ? undefined : s.handleMainTouchCancel}
          >
            {showLock ? (
              <div className="p-5 pb-8 space-y-5 overflow-y-auto h-full">
                <RealitySlideCard />
                <VisionHeroCard />
                <PowerList
                  onOpenShutdown={() => s.setShowShutdown(true)}
                  todayWin={s.todayWin}
                  onUpdate={(data) => {
                    if (session?.user?.id && data && 'id' in data) {
                      queryClient.setQueryData(dashboardKeys.main(session.user.id), (old: unknown) => {
                        if (!old || typeof old !== 'object') return old;
                        return { ...(old as Record<string, unknown>), todayWin: data };
                      });
                    } else {
                      void s.refresh();
                    }
                  }}
                  planDaySignal={s.planDaySignal}
                />
                <FoodQuickCapture
                  refreshSignal={s.nutritionKey}
                  onSaved={() => { s.refresh(); s.setNutritionKey(k => k + 1); }}
                />
                {s.todayWin && isAfter20() && (
                  <Pressable onClick={() => s.setShowShutdown(true)} className="flex w-full items-center justify-center gap-2 rounded-[var(--radius-grouped)] border border-primary/20 bg-primary/10 p-4 text-sm font-semibold text-primary hover:bg-primary/20 ui-interactive mt-4">
                    Domknij Dzień (Rytuał Wieczorny)
                  </Pressable>
                )}
              </div>
            ) : (
              <>
                <ErrorBoundary inline>
                  <div className={s.view === 'dzis' ? 'tab-panel tab-panel--active' : 'tab-panel'}>
                    {visitedTabs.includes('dzis') && <DashboardDzisTab />}
                  </div>
                </ErrorBoundary>
                <ErrorBoundary inline>
                  <div className={s.view === 'tydzien' ? 'tab-panel tab-panel--active' : 'tab-panel'}>
                    {visitedTabs.includes('tydzien') && (
                      <Suspense fallback={<ViewFallback />}>
                        <DashboardTydzienTab
                          weeklyCalories={s.weeklyCalories}
                          nutritionKey={s.nutritionKey}
                          onOpenActionCenter={handleOpenActionCenter}
                        />
                      </Suspense>
                    )}
                  </div>
                </ErrorBoundary>
                <ErrorBoundary inline>
                  <div className={s.view === 'historia' ? 'tab-panel tab-panel--active' : 'tab-panel'}>
                    {visitedTabs.includes('historia') && <Suspense fallback={<ViewFallback />}><DashboardHistoriaTab /></Suspense>}
                  </div>
                </ErrorBoundary>
              </>
            )}
          </main>
        </div>

        <DashboardFastCaptureMenu
          show={!showLock && s.showFastCapture}
          onClose={() => s.setShowFastCapture(false)}
          items={fastCaptureItems}
          tools={workspaceTools}
          badges={{ todo: s.urgentTodoCount }}
          userId={userId}
          onRefresh={s.refresh}
        />
        <DashboardNavBar
          view={s.view}
          navigateTo={s.navigateTo}
          urgentTodoCount={s.urgentTodoCount}
          navItems={navItems}
          fastCaptureActive={s.showFastCapture}
          onFastCaptureToggle={() => s.setShowFastCapture(v => !v)}
          hidden={showLock}
        />

        <DashboardModals
          showMorningPlan={s.showMorningPlan} setShowMorningPlan={s.setShowMorningPlan}
          morningPlanTargetDate={s.morningPlanTargetDate} setMorningPlanTargetDate={s.setMorningPlanTargetDate}
          showShutdown={s.showShutdown} setShowShutdown={s.setShowShutdown}
          userId={userId}
          gapLastLoggedDate={s.gapLastLoggedDate} setGapLastLoggedDate={s.setGapLastLoggedDate}
          showWeeklyReview={s.showWeeklyReview} setShowWeeklyReview={s.setShowWeeklyReview}
          setTaskReviewDoneThisWeek={s.setTaskReviewDoneThisWeek}
          showQuickFoodEntry={s.showQuickFoodEntry} setShowQuickFoodEntry={s.setShowQuickFoodEntry}
          foodEditEntry={s.foodEditEntry} setFoodEditEntry={s.setFoodEditEntry}
          actionCenterOpen={s.actionCenterOpen} setActionCenterOpen={s.setActionCenterOpen}
          reloadPendingActions={s.reloadPendingActions}
          refresh={s.refresh} setNutritionKey={s.setNutritionKey}
        />

        <Suspense fallback={null}>{showSearch && <SearchModal onClose={() => s.setShowSearch(false)} />}</Suspense>
      </div>
    </ScreenActionsContext.Provider>
    </DashboardContext.Provider>
  );
}

export default function Dashboard() {
  const session = useSession();
  if (!session) return null;
  return (
    <>
      <DashboardContent />
      <ReviewGate />
    </>
  );
}
