import { Pressable } from '../ui/ControlPrimitives';
import { getTodayWarsaw, getWarsawHour } from '../../lib/date';
import { Brain, CheckCircle2 } from 'lucide-react';
import { useUserId } from '../../store/useStore';
import { useDailySnapshotQuery, useSaveDayScoreMutation } from '../../lib/dailySnapshotApi';
import WeekDots from './WeekDots';

const SCORES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export default function DailySnapshotCard() {
  const userId = useUserId();
  const today = getTodayWarsaw();
  const hourNum = getWarsawHour();

  const { data, isLoading: loading } = useDailySnapshotQuery(userId, today);
  const saveScoreMutation = useSaveDayScoreMutation(userId, today);

  const midday = data?.midday ?? null;
  const dayScore = data?.dayScore ?? null;
  const savingScore = saveScoreMutation.isPending;

  if (!userId) return null;

  const saveScore = (score: number) => {
    if (savingScore) return;
    saveScoreMutation.mutate(score);
  };

  if (loading || !data) return null;

  const isYesterday = data.date != null && data.date !== today;
  const showScorePicker = hourNum >= 17 && dayScore == null;

  return (
    <section className="card p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Brain size={13} className="text-primary" />
          <p className="text-2xs font-bold tracking-[var(--ds-arbitrary-0-15em)] text-text-muted">
            Stan dnia
          </p>
        </div>
        <div className="flex items-center gap-2">
          {dayScore != null && (
            <span className="text-xs font-semibold text-text-primary">{dayScore}/10</span>
          )}
        </div>
      </div>

      <WeekDots days={data?.weekDays ?? []} today={today} />

      {/* Midday blocker */}
      {midday?.blocker && (
        <div className="flex items-start gap-2.5 rounded-lg border border-danger/20 bg-danger/5 px-3.5 py-2.5">
          <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-danger" />
          <div>
            <span className="block text-2xs font-semibold tracking-wide text-danger">Bloker południowy{isYesterday ? ' (wczoraj)' : ''}</span>
            <p className="text-xs font-medium leading-snug text-text-secondary mt-0.5">{midday.blocker}</p>
          </div>
        </div>
      )}

      {/* Evening Extraction (Kronika) */}
      {data?.eveningExtraction && (
        <div className="border-t border-border-custom/50 pt-4">
          <p className="text-2xs font-semibold tracking-wide text-text-muted mb-1.5">
            Kronika Dnia{isYesterday ? ' (wczoraj)' : ''}
          </p>
          <div className="text-xs leading-relaxed text-text-secondary whitespace-pre-wrap">
            {data.eveningExtraction}
          </div>
        </div>
      )}



      {/* Quick day score — shows after 17:00 if not yet scored */}
      {showScorePicker && (
        <div className="pt-2 border-t border-border-custom/50 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-2xs font-semibold tracking-wide text-text-muted">Ocena Dnia (1–10)</p>
            <span className="text-2xs text-text-muted">Jak podsumowujesz dzisiejszy dzień?</span>
          </div>
          <div className="grid grid-cols-10 gap-1">
            {SCORES.map(s => (
              <Pressable
                key={s}
                onClick={() => saveScore(s)}
                disabled={savingScore}
                className={`flex h-9 items-center justify-center rounded-lg text-xs font-semibold ui-interactive active:scale-90 cursor-pointer disabled:opacity-[var(--opacity-40)] ${
                  s <= 3
                    ? 'bg-danger/10 text-danger hover:bg-danger/25 border border-danger/20'
                    : s <= 6
                    ? 'bg-warning/10 text-warning hover:bg-warning/25 border border-warning/20'
                    : 'bg-success/10 text-success hover:bg-success/25 border border-success/20'
                }`}
              >
                {s}
              </Pressable>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
