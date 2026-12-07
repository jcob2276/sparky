import { Inbox } from 'lucide-react';
import EmptyState from '../../ui/EmptyState';
import WeeklyReviewTaskRow from './WeeklyReviewTaskRow';
import { useWeeklyReview } from './context/WeeklyReviewContext';

export default function WeeklyReviewInboxTriage() {
  const { inboxItems, sections, stageUpdate, getStagedItem, pendingUpdates, resetTaskUpdate } = useWeeklyReview();

  return (
    <section className="space-y-4" aria-labelledby="weekly-review-inbox">
      <h3 id="weekly-review-inbox" className="text-sm font-semibold">Skrzynka zadań</h3>
      {inboxItems.length ? (
        <ul className="divide-y divide-border-custom rounded-xl border border-border-custom bg-surface">
          {inboxItems.map((item) => (
            <WeeklyReviewTaskRow key={item.id} task={getStagedItem(item)} sections={sections} changed={Boolean(pendingUpdates[item.id])}
              onChange={(patch) => stageUpdate(item.id, patch)} onReset={() => resetTaskUpdate(item.id)} />
          ))}
        </ul>
      ) : <EmptyState icon={<Inbox size={22} />} label="Brak zadań w skrzynce do przejrzenia." />}
    </section>
  );
}
