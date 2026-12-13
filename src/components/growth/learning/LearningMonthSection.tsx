import { Plus } from 'lucide-react';
import { MAX_ACTIVE_PER_MONTH, type LearningAssignment } from '../../../lib/learning/learningModel';
import DataStateNotice from '../../core/DataStateNotice';
import Button from '../../ui/Button';
import Skeleton from '../../ui/Skeleton';
import LearningAssignmentCard from './LearningAssignmentCard';
import { MONTH_NAMES_PL } from '../../../lib/date';

interface LearningMonthSectionProps {
  monthStart: string;
  today: string;
  assignments: LearningAssignment[];
  loggedToday: Record<string, number>;
  skillLabels: Record<string, string>;
  loading: boolean;
  error: Error | null;
  busyId: string | null;
  onToggleToday: (assignment: LearningAssignment) => void;
  onDrop: (assignment: LearningAssignment) => void;
  onAdd: () => void;
}

export default function LearningMonthSection({
  monthStart,
  today,
  assignments,
  loggedToday,
  skillLabels,
  loading,
  error,
  busyId,
  onToggleToday,
  onDrop,
  onAdd,
}: LearningMonthSectionProps) {
  const monthName = MONTH_NAMES_PL[Number(monthStart.slice(5, 7)) - 1] ?? '';
  const activeCount = assignments.filter((a) => a.status === 'active').length;
  const full = activeCount >= MAX_ACTIVE_PER_MONTH;

  return (
    <section className="space-y-3" aria-labelledby="learning-month-title">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 id="learning-month-title" className="text-lg font-semibold tracking-tight text-text-primary">
            Ten miesiąc ({monthName})
          </h2>
          <p className="text-xs text-text-muted">
            {activeCount} z {MAX_ACTIVE_PER_MONTH} miejsc zajętych
          </p>
        </div>
        <Button onClick={onAdd} disabled={full || loading} size="sm" icon={<Plus size={14} />} title={full ? 'Limit pozycji na miesiąc' : undefined}>
          Dodaj
        </Button>
      </div>

      {error && <DataStateNotice tone="warning" title="Nie udało się wczytać planu nauki" detail={error.message} />}

      {loading ? (
        <Skeleton className="h-40 w-full rounded-lg" />
      ) : (
        <>
        {assignments.length === 0 && <p className="text-sm text-text-muted">Nic nie jest zaplanowane na ten miesiąc. Wybierz książkę, kurs lub link z Pocketa.</p>}
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {assignments.map((assignment) => (
            <LearningAssignmentCard
              key={assignment.id}
              assignment={assignment}
              skillLabel={assignment.skill_id ? skillLabels[assignment.skill_id] : null}
              today={today}
              loggedToday={loggedToday[assignment.id] ?? 0}
              busy={busyId === assignment.id}
              onToggleToday={() => onToggleToday(assignment)}
              onDrop={() => onDrop(assignment)}
            />
          ))}
          {Array.from({ length: Math.max(0, MAX_ACTIVE_PER_MONTH - activeCount) }, (_, index) => (
            <li key={`empty-${index}`} className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border-custom p-4 text-center">
              <p className="text-sm text-text-muted">Wolne miejsce</p>
              <Button onClick={onAdd} size="sm" variant="secondary" icon={<Plus size={14} />}>Wybierz materiał</Button>
            </li>
          ))}
        </ul>
        </>
      )}
    </section>
  );
}
