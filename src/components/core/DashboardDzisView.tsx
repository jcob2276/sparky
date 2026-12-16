import { Suspense, type ReactNode } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import type { TodayLayout, TodaySectionId } from '../../lib/todayLayout';
import { TODAY_SECTIONS } from '../../lib/todayLayout';
import PowerList, { type PowerListProps } from '../lifestyle/PowerList';
import DailyStrainCard from '../biometrics/DailyStrainCard';
import { UrgentObligationsBanner } from '../terminy/UrgentObligationsBanner';
import { UpcomingObligationsStrip } from '../terminy/UpcomingObligationsStrip';
import Button from '../ui/Button';
import Sheet from '../ui/Sheet';
import Skeleton from '../ui/Skeleton';
import BodyMeasureBanner from './bodyMeasure/BodyMeasureBanner';
import DataStateNotice from './DataStateNotice';
import TodayBrief from './brief/TodayBrief';
import DailySnapshotCard from './DailySnapshotCard';
import FoodQuickCapture from './nutrition/FoodQuickCapture';
import { ThreeSpheresGoalsCard } from './ThreeSpheresGoalsCard';
import TodayRunwayCard from './TodayRunwayCard';
import VisionHeroCard from './VisionHeroCard';
import RealitySlideCard from './slide/RealitySlideCard';
import { TodayLayoutEditor } from './TodayLayoutEditor';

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

/** Karta w kolumnie desktopu: szerokość kolumny, bez rozciągania wiersza do sąsiada. */
const DESK_CARD = 'md:mb-6 md:inline-block md:w-full md:break-inside-avoid';
const DESK_SPAN = `${DESK_CARD} md:column-span-all`;

export function DashboardDzisView(props: DashboardDzisViewProps) {
  const sections: Record<TodaySectionId, ReactNode> = {
    slide: <RealitySlideCard />,
    vision: <VisionHeroCard />,
    goals: <ThreeSpheresGoalsCard />,
    plan: <PowerList {...props.plan} />,
    recovery: <DailyStrainCard refreshSignal={props.nutritionKey + props.workoutKey} />,
    food: <FoodQuickCapture refreshSignal={props.nutritionKey} onSaved={props.onFoodSaved} />,
    agenda: <TodayRunwayCard />,
    snapshot: <DailySnapshotCard />,
  };

  const visible = props.layout.sections.filter(section => section.visible);

  const renderCard = (section: { id: TodaySectionId; visible: boolean }) => {
    const meta = TODAY_SECTIONS.find(item => item.id === section.id);
    return (
      <div
        key={section.id}
        data-today-section={section.id}
        id={section.id === 'food' ? 'meal-composer' : undefined}
        className="w-full min-w-0 space-y-1.5"
      >
        {meta && (
          <div className="flex items-center justify-between px-1">
            <span className="text-2xs font-bold uppercase tracking-wider text-text-muted">
              {meta.label}
            </span>
          </div>
        )}
        <div className="transition-transform duration-150 ease-out active:scale-[0.99]">
          <Suspense fallback={<Skeleton variant="card" lines={4} />}>
            {sections[section.id]}
          </Suspense>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-full bg-background px-3.5 py-4 pb-36 sm:px-5 md:px-8 md:pb-8 xl:px-10">
      <div className="mx-auto w-full max-w-xl md:max-w-[var(--content-wide)]">
        <div className="mb-4 space-y-2">
          <TodayBrief userId={props.userId} todayWin={props.plan.todayWin} />
          <UrgentObligationsBanner userId={props.userId} onNavigateToTerminy={props.onOpenTerminy} />
          <UpcomingObligationsStrip userId={props.userId} onNavigateToTerminy={props.onOpenTerminy} />
        </div>

        <div className="flex flex-col gap-4 md:block md:columns-2 md:gap-6">
          <div className={`space-y-2 ${DESK_CARD}`}>
            <BodyMeasureBanner userId={props.userId} />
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
          </div>

          {props.layoutLoading ? (
            <div className={DESK_SPAN}><Skeleton variant="card" lines={5} /></div>
          ) : visible.length === 0 ? (
            <p className={`rounded-2xl border border-dashed border-border-custom p-6 text-center text-sm text-text-muted ${DESK_SPAN}`}>
              Wszystkie sekcje są ukryte. Wybierz „Edytuj układ Dziś”, aby je przywrócić.
            </p>
          ) : (
            visible.map(section => (
              <div key={section.id} className={section.id === 'slide' ? DESK_SPAN : DESK_CARD}>
                {renderCard(section)}
              </div>
            ))
          )}

          <div className={`flex justify-center pt-2 ${DESK_SPAN}`}>
          <Button
            variant="ghost"
            size="sm"
            className="min-h-9 rounded-full px-4 text-xs font-semibold text-text-muted hover:text-text-primary"
            icon={<SlidersHorizontal size={14} />}
            disabled={props.layoutLoading || props.layoutError}
            onClick={props.onEdit}
          >
            Edytuj układ Dziś
          </Button>
          </div>
        </div>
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
