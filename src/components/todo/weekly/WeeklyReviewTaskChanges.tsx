import { formatShortDateWarsaw } from '../../../lib/date';
import { LIFE_SPHERES } from '../../../lib/projects/lifeSpheres';
import { useWeeklyReview } from './context/WeeklyReviewContext';

export default function WeeklyReviewTaskChanges() {
  const { sectionItems, sections, pendingUpdates, getStagedItem } = useWeeklyReview();
  const changed = sectionItems.filter(({ id }) => pendingUpdates[id]);
  if (!changed.length) return null;

  return (
    <section className="space-y-2" aria-label="Zmiany w zadaniach">
      <h4 className="text-sm font-semibold">Zmiany do zapisania</h4>
      <ul className="divide-y divide-border-custom rounded-xl border border-border-custom bg-surface">
        {changed.map((item) => {
          const task = getStagedItem(item);
          const patch = pendingUpdates[item.id];
          const details = [
            'section_id' in patch ? sections.find(({ id }) => id === task.section_id)?.name ?? 'Skrzynka' : null,
            'category' in patch ? LIFE_SPHERES.find(({ id }) => id === task.category)?.label ?? task.category ?? 'Bez kategorii' : null,
            'due_date' in patch ? (task.due_date ? `Plan: ${formatShortDateWarsaw(task.due_date)}` : 'Bez daty') : null,
            'deadline_date' in patch ? (task.deadline_date ? `Termin: ${formatShortDateWarsaw(task.deadline_date)}` : 'Bez terminu końcowego') : null,
            'notes' in patch ? 'Zmieniona notatka' : null,
            task.status === 'done' ? 'Zrobione' : task.status === 'dropped' ? 'Odpuszczone' : null,
          ].filter(Boolean);
          return (
            <li key={item.id} className="space-y-1 px-3 py-2">
              <p className="break-words text-sm font-medium">{task.title}</p>
              {details.length > 0 && <p className="break-words text-xs text-text-secondary">{details.join(' · ')}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
