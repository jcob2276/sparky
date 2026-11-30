import { useQuery } from '@tanstack/react-query';
import { Briefcase, Mic } from 'lucide-react';
import Button from '../../ui/Button';
import Skeleton from '../../ui/Skeleton';
import SalesNumbersFields from '../salesNumbers/SalesNumbersFields';
import { useDaySalesNumbers } from '../salesNumbers/useDaySalesNumbers';
import { fetchRecordedCallsSummary } from '../../../lib/closer/closerTodayCalls';
import { closerKeys } from '../../../lib/queryKeys';
import { notify } from '../../../lib/notify';

interface Props {
  userId: string;
  date: string;
}

const hours = (h: number) => `${String(Math.round(h * 10) / 10).replace('.', ',')} h`;
const minutes = (s: number) => `${Math.round(s / 60)} min`;

/** Praca dnia w domknięciu: rozmowy nagrane przez Fathom i czas pracy liczą się same, liczby lejka wpisujesz tutaj. */
export default function ShutdownWorkCard({ userId, date }: Props) {
  const day = useDaySalesNumbers(userId, date);
  const calls = useQuery({
    queryKey: [...closerKeys.day(userId, date), 'recorded-calls'],
    queryFn: () => fetchRecordedCallsSummary(userId, date),
    staleTime: 60_000,
  });

  if (day.loading) return <Skeleton className="h-40 w-full rounded-2xl" />;
  const workHours = Number(day.row?.work_hours ?? 0);
  const recorded = calls.data;

  const save = async () => {
    if (await day.save()) notify('Zapisano liczby dnia', 'success');
  };

  return (
    <section className="space-y-3 rounded-2xl border border-border-custom/50 bg-surface/40 p-3" aria-label="Praca dziś">
      <div className="flex items-center gap-2">
        <Briefcase size={14} className="text-primary" aria-hidden="true" />
        <span className="text-xs font-bold text-text-primary">Praca dziś</span>
        {workHours > 0 && <span className="ml-auto text-2xs font-semibold tabular-nums text-text-muted">{hours(workHours)} pracy</span>}
      </div>
      {recorded && recorded.count > 0 && (
        <p className="flex items-center gap-1.5 text-xs text-text-secondary">
          <Mic size={12} className="shrink-0 text-text-muted" aria-hidden="true" />
          Nagrane w Fathom: {recorded.count} {recorded.count === 1 ? 'rozmowa' : 'rozmowy'}, {minutes(recorded.totalSeconds)}
          {recorded.avgScore != null ? ` · ocena ${String(recorded.avgScore).replace('.', ',')}/10` : ''}
        </p>
      )}
      <SalesNumbersFields idPrefix="shutdown" draft={day.draft} onChange={day.patchDraft} disabled={day.saving} showNote={false} />
      <Button size="sm" variant="tonal" onClick={() => void save()} disabled={!day.complete} loading={day.saving} className="w-full">
        Zapisz liczby dnia
      </Button>
    </section>
  );
}
