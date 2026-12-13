import type { useDesktopData } from '../shell/useDesktopData';
import { EyesCard, MusclesCard, WeightCard } from './BodyCards';
import { GoalsCard, HabitCard, LabsCard, LinkCard, MoneyCard, TodoCard } from './OtherCards';
import { ScreenWeekCard } from './ScreenCards';
import { SleepCard } from './SleepCards';

export default function DesktopOverview({ userId, data }: { userId: string; data: ReturnType<typeof useDesktopData> }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2"><GoalsCard goals={data.goals} /></div>
        <TodoCard moves={data.moves} />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <SleepCard oura={data.oura} />
        <ScreenWeekCard userId={userId} href="/dashboard?tab=screens" />
        <WeightCard body={data.body} />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <LinkCard phone={data.phoneUsage} oura={data.oura} />
        <MoneyCard userId={userId} />
        <HabitCard logs={data.lenieLogs} />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <MusclesCard sessions={data.sessions} />
        <LabsCard userId={userId} />
        <EyesCard />
      </div>
    </div>
  );
}
