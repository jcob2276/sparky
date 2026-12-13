import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import type { TodayLayout, TodaySectionId } from '../../lib/todayLayout';
import { TODAY_SECTIONS } from '../../lib/todayLayout';
import type { PowerListProps } from '../lifestyle/PowerList';
import { UrgentObligationsBanner } from '../terminy/UrgentObligationsBanner';
import { UpcomingObligationsStrip } from '../terminy/UpcomingObligationsStrip';
import Button from '../ui/Button';
import Sheet from '../ui/Sheet';
import Skeleton from '../ui/Skeleton';
import { Pressable } from '../ui/ControlPrimitives';
import BodyMeasureBanner from './bodyMeasure/BodyMeasureBanner';
import DataStateNotice from './DataStateNotice';
import DailyStrainCard from '../biometrics/DailyStrainCard';
import DirectionCard from './today/DirectionCard';
import TodoCard from './today/TodoCard';
import RealitySlideCard from './slide/RealitySlideCard';
import { TodayLayoutEditor } from './TodayLayoutEditor';
import ScreenHeader from './screen/ScreenHeader';
import TodayHero from './today/TodayHero';
import DayTasks from './today/DayTasks';
import FoodCard from './today/FoodCard';
import SalesQuickAdd from './today/SalesQuickAdd';
import NextEvents from './today/NextEvents';
import EveningPanel, { EveningHeadline } from './today/EveningPanel';
import { formatDayHeading, getWarsawHour } from '../../lib/date';

export interface DashboardDzisViewProps {
  userId: string;
  layout: TodayLayout;
  layoutLoading: boolean;
  layoutError: boolean;
  saving: boolean;
  editing: boolean;
  onEdit: () => void;
  onCloseEditor: () => void;
  onSaveLayout: (value: TodayLayout) => Promise<unknown>;
  onRetryLayout: () => void;
  plan: PowerListProps;
  nutritionKey: number;
  workoutKey: number;
  onFoodSaved: () => void;
  onOpenTerminy: () => void;
  weeklyReviewDue: boolean;
  onOpenWeeklyReview: () => void;
}

/** Od tej godziny „Dziś” samo przechodzi w wieczór, a o północy wraca na dzień. */
const EVENING_FROM_HOUR = 20;

/** Te sekcje mają stałe miejsce w układzie dnia (kierunek, plan, jedzenie, następne wydarzenia). */
const REPLACED: TodaySectionId[] = ['plan', 'food', 'agenda', 'vision', 'goals', 'recovery', 'snapshot'];

export function DashboardDzisView(props: DashboardDzisViewProps) {
  const [hour, setHour] = useState(getWarsawHour);
  useEffect(() => {
    const id = setInterval(() => setHour(getWarsawHour()), 60_000);
    return () => clearInterval(id);
  }, []);
  const evening = hour >= EVENING_FROM_HOUR;
  const sections: Partial<Record<TodaySectionId, ReactNode>> = {
    slide: <RealitySlideCard />,
  };
  const more = props.layout.sections.filter(section => section.visible && !REPLACED.includes(section.id));

  return (
    <div className="day-screen motion-screen">
      <div className="motion-stack day-stack">
        <ScreenHeader
          date={formatDayHeading(new Date())}
          title={evening ? 'Wieczór' : 'Dziś'}
        />

        {/* Zaległe pomiary i pilne terminy na samej górze: mają uwierać, dopóki nie są zrobione. */}
        <BodyMeasureBanner userId={props.userId} />
        <UrgentObligationsBanner userId={props.userId} onNavigateToTerminy={props.onOpenTerminy} />

        {/* Jedzenie z makro od razu pod zaległościami: używane codziennie. */}
        <FoodCard refreshSignal={props.nutritionKey} onSaved={props.onFoodSaved} />

        {evening
          ? <EveningHeadline userId={props.userId} />
          : <TodayHero userId={props.userId} todayWin={props.plan.todayWin} />}

        <DayTasks userId={props.userId} plan={props.plan} evening={evening} />

        <TodoCard userId={props.userId} skipIds={(props.plan.todayWin?.daily_win_tasks ?? []).flatMap(task => (task.todo_id ? [task.todo_id] : []))} />

        {/* Kierunek w środku: ważny, ale nie do codziennego klikania. */}
        <DirectionCard />

        {evening ? (
          <EveningPanel userId={props.userId} plan={props.plan} />
        ) : (
          <>
            <SalesQuickAdd userId={props.userId} />
            <NextEvents userId={props.userId} />
          </>
        )}

        <UpcomingObligationsStrip userId={props.userId} onNavigateToTerminy={props.onOpenTerminy} />

        {props.layout.sections.some(section => section.id === 'recovery' && section.visible) && (
          <div data-today-section="recovery">
            <Suspense fallback={<Skeleton variant="card" lines={4} />}>
              <DailyStrainCard refreshSignal={props.nutritionKey + props.workoutKey} />
            </Suspense>
          </div>
        )}

        {props.layoutError && (
          <div className="space-y-2">
            <DataStateNotice
              tone="warning"
              title="Nie udało się wczytać Twojego układu"
              detail="Pokazujemy ostatnio dostępny układ lub domyślny. Ponów odczyt przed edycją, aby nie nadpisać zapisanych ustawień."
            />
            <Button variant="outline" onClick={props.onRetryLayout}>
              Ponów odczyt układu
            </Button>
          </div>
        )}

        <details className="day-more">
          <summary>Więcej</summary>
          <div>
            {props.layoutLoading ? <Skeleton variant="card" lines={5} /> : more.map(section => (
              <div key={section.id} data-today-section={section.id} className="space-y-1">
                <p className="day-meta px-1 font-semibold">{TODAY_SECTIONS.find(item => item.id === section.id)?.label}</p>
                <Suspense fallback={<Skeleton variant="card" lines={4} />}>{sections[section.id]}</Suspense>
              </div>
            ))}
            <Pressable className="day-pill" onClick={props.onEdit} disabled={props.layoutLoading || props.layoutError}>
              <SlidersHorizontal size={15} aria-hidden="true" />Edytuj układ Dziś
            </Pressable>
          </div>
        </details>
      </div>

      <Sheet
        open={props.editing}
        onOpenChange={open => {
          if (!open && !props.saving) props.onCloseEditor();
        }}
        title="Twój układ Dziś"
        side="bottom"
        compact
      >
        {props.editing && (
          <TodayLayoutEditor
            layout={props.layout}
            saving={props.saving}
            onSave={props.onSaveLayout}
            onClose={props.onCloseEditor}
          />
        )}
      </Sheet>
    </div>
  );
}
