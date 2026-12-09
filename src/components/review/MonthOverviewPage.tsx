import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useWarsawDayChange } from '../../hooks/useWarsawDayChange';
import { formatShortDateWarsaw, getTodayWarsaw } from '../../lib/date';
import { weekStartOf } from '../../lib/goal/reviewCycle';
import { fetchMonthStats } from '../../lib/goal/reviewMonthContext.data';
import type { ReviewMonthStats } from '../../lib/goal/reviewCycle.types';
import { reviewCycleKeys } from '../../lib/queryKeys';
import { useUserId } from '../../store/useStore';
import Button from '../ui/Button';
import Skeleton from '../ui/Skeleton';
import ReviewMonthMirror from './ReviewMonthMirror';
import { shiftDateStr } from '../../lib/date';

function MonthOverviewView({ range, stats, loading, failed, retry }: {
  range: string;
  stats?: ReviewMonthStats;
  loading: boolean;
  failed: boolean;
  retry: () => void;
}) {
  return (
    <div className="mx-auto max-w-xl space-y-4 p-5 pb-24">
      <header className="flex items-center gap-3">
        <Link to="/historia" aria-label="Wróć do historii"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border-custom">
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1 className="font-display text-2xl font-semibold">Podsumowanie 28 dni</h1>
          <p className="text-sm text-text-secondary">{range}</p>
        </div>
      </header>
      {loading && <div role="status" aria-label="Wczytuję podsumowanie"><Skeleton variant="block" /></div>}
      {failed && (
        <div className="space-y-2" role="status">
          <p className="text-sm text-text-secondary">Nie udało się wczytać podsumowania.</p>
          <Button type="button" variant="outline" onClick={retry}>Spróbuj ponownie</Button>
        </div>
      )}
      {stats && <ReviewMonthMirror stats={stats} ladderWeeks={[]} />}
    </div>
  );
}

export default function MonthOverviewPage() {
  const userId = useUserId();
  const [today, setToday] = useState(getTodayWarsaw);
  useWarsawDayChange(() => setToday(getTodayWarsaw()));
  const thisWeek = weekStartOf(today);
  const periodStart = shiftDateStr(thisWeek, -28);
  const periodEnd = shiftDateStr(thisWeek, -1);
  const query = useQuery({
    queryKey: reviewCycleKeys.monthOverview(userId ?? '', periodStart),
    queryFn: () => fetchMonthStats(userId ?? '', { periodStart, periodEnd }),
    enabled: Boolean(userId),
  });

  if (!userId) return null;
  const range = `${formatShortDateWarsaw(periodStart)} – ${formatShortDateWarsaw(periodEnd)}`;
  return <MonthOverviewView range={range} stats={query.data} loading={query.isPending}
    failed={query.isError} retry={() => { void query.refetch(); }} />;
}
