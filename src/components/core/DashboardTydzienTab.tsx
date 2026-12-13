/**
 * @component DashboardTydzienTab
 * @role Zakładka TYDZIEŃ — Direction (review/KPI/sprint) + NutritionCard.
 * @usedBy Dashboard
 */
import { Suspense, memo, useState } from 'react';
import { useSession } from '../../store/useStore';
import Skeleton from '../ui/Skeleton';
import ScreenHeader from './screen/ScreenHeader';
import { DropoffCard, RhythmCard, TrendCards } from './week/WeekCards';
import { Pressable } from '../ui/ControlPrimitives';
import WeeklyPatternCard from './WeeklyPatternCard';
import WeeklyNutritionPulse from './WeeklyNutritionPulse';
import FoodIntegrityCard from './nutrition/FoodIntegrityCard';
import WeeklyBodyPulse from './WeeklyBodyPulse';
import WeeklyFatGoalCard from './WeeklyFatGoalCard';
import Direction from '../lifestyle/Direction';

import { formatWeekSpan, getTodayWarsaw } from '../../lib/date';
import { getWeekStartWarsaw } from '../../lib/growth/growth';

function ViewFallback() {
  return (
    <Skeleton variant="block" className="min-h-[var(--ds-h-220px)]" />
  );
}

interface Props {
  weeklyCalories: number;
  nutritionKey: number;
  onOpenActionCenter: () => void;
}

type WeekSubTab = 'rhythm' | 'body' | 'direction';

export const DashboardTydzienTab = memo(function DashboardTydzienTab({ weeklyCalories, nutritionKey, onOpenActionCenter }: Props) {
  const session = useSession();
  const [subTab, setSubTab] = useState<WeekSubTab>('rhythm');

  if (!session) return null;

  const today = getTodayWarsaw();
  const weekStart = getWeekStartWarsaw(today);
  const weekRange = formatWeekSpan(weekStart);

  return (
    <div className="day-screen motion-screen">
      <div className="motion-stack day-stack">
        <ScreenHeader date={weekRange} title="Tydzień" />

        <RhythmCard />

        <div className="day-segment" role="group" aria-label="Sekcje tygodnia">
          {TABS.map((tab) => (
            <Pressable key={tab.id} aria-pressed={subTab === tab.id} onClick={() => setSubTab(tab.id)}>{tab.label}</Pressable>
          ))}
        </div>

        <div key={subTab} className="motion-stack day-stack w-full">
          {subTab === 'rhythm' && (
            <>
              <DropoffCard />
              <TrendCards />
              <WeeklyPatternCard />
            </>
          )}

          {subTab === 'body' && (
            <>
              <WeeklyBodyPulse />
              <WeeklyNutritionPulse weeklyCalories={weeklyCalories} refreshSignal={nutritionKey} />
              <FoodIntegrityCard />
              <WeeklyFatGoalCard />
            </>
          )}

          {subTab === 'direction' && (
            <Suspense fallback={<ViewFallback />}>
              <Direction onOpenActionCenter={onOpenActionCenter} />
            </Suspense>
          )}
        </div>
      </div>
    </div>
  );
});

const TABS: Array<{ id: WeekSubTab; label: string }> = [
  { id: 'rhythm', label: 'Trendy' },
  { id: 'body', label: 'Ciało' },
  { id: 'direction', label: 'Kierunek' },
];
