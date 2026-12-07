import { CheckCircle2 } from 'lucide-react';
import { Pressable } from '../../ui/ControlPrimitives';
import EmptyState from '../../ui/EmptyState';
import WeeklyReviewTaskRow from './WeeklyReviewTaskRow';
import { useWeeklyReview } from './context/WeeklyReviewContext';

export default function WeeklyReviewSectionAudit() {
  const {
    activeSections, currentSectionIdx, setCurrentSectionIdx, sectionItems, sections,
    getStagedItem, stageUpdate, pendingUpdates, resetTaskUpdate,
  } = useWeeklyReview();
  const currentSection = activeSections[currentSectionIdx];

  const tasks = sectionItems.map(getStagedItem).filter((task) => task.section_id === currentSection?.id);

  return (
    <section className="space-y-4" aria-labelledby="weekly-review-projects">
      <h3 id="weekly-review-projects" className="text-sm font-semibold">Zadania w sekcjach</h3>

      {!currentSection ? (
        <EmptyState icon={<CheckCircle2 size={22} />} label="Brak zadań w sekcjach do przejrzenia." />
      ) : (
        <>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Sekcje zadań">
            {activeSections.map((section, idx) => {
              const count = sectionItems.filter((item) => {
                const task = getStagedItem(item);
                return task.section_id === section.id && task.status === 'open';
              }).length;
              return (
                <Pressable key={section.id} onClick={() => setCurrentSectionIdx(idx)} aria-pressed={idx === currentSectionIdx}
                  className={`min-h-11 rounded-lg border px-3 text-xs font-medium ${idx === currentSectionIdx
                    ? 'border-primary bg-primary text-on-accent' : 'border-border-custom text-text-secondary'}`}>
                  {section.name} · {count}
                </Pressable>
              );
            })}
          </div>
          {tasks.length ? (
            <ul className="divide-y divide-border-custom rounded-xl border border-border-custom bg-surface" aria-label={currentSection.name}>
              {tasks.map((task) => (
                <WeeklyReviewTaskRow key={task.id} task={task} sections={sections} changed={Boolean(pendingUpdates[task.id])}
                  onChange={(patch) => stageUpdate(task.id, patch)} onReset={() => resetTaskUpdate(task.id)} />
              ))}
            </ul>
          ) : <p className="text-sm text-text-muted">W tej sekcji nie ma już zadań do przejrzenia.</p>}
        </>
      )}
    </section>
  );
}
