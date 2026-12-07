import { useId, useState } from 'react';
import { Check, ChevronDown, MinusCircle, RotateCcw } from 'lucide-react';
import { combineDateTimeWarsawISO, formatShortDateWarsaw, warsawTimeOfDay } from '../../../lib/date';
import { LIFE_SPHERES } from '../../../lib/projects/lifeSpheres';
import type { TodoItemRow, TodoItemUpdate, TodoSectionRow } from '../../../lib/todo/todo';
import Button from '../../ui/Button';
import { ControlInput, ControlSelect, ControlTextarea } from '../../ui/ControlPrimitives';

const fieldClass = 'min-h-11 w-full rounded-lg border border-border-custom bg-surface px-2.5 text-sm text-text-primary';

export default function WeeklyReviewTaskRow({ task, sections, changed, onChange, onReset }: {
  task: TodoItemRow;
  sections: TodoSectionRow[];
  changed: boolean;
  onChange: (patch: TodoItemUpdate) => void;
  onReset: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const fieldsId = useId();
  const project = sections.find(({ id }) => id === task.section_id);
  const category = LIFE_SPHERES.find(({ id }) => id === task.category);
  const closed = task.status !== 'open';

  function setDay(due_date: string | null) {
    const time = task.scheduled_time ? warsawTimeOfDay(task.scheduled_time) : null;
    onChange({
      due_date,
      scheduled_time: due_date && time ? combineDateTimeWarsawISO(due_date, time) : null,
      ai_bucket: null,
    });
  }

  return (
    <li className="space-y-3 px-3 py-3 sm:px-4">
      <Button variant="ghost" size="sm" onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded} aria-controls={fieldsId}
        className="flex w-full items-start justify-between gap-3 px-0 text-left">
        <span className="min-w-0 flex-1 space-y-1">
          <span className="block whitespace-normal break-words text-sm font-semibold text-text-primary">{task.title || 'Zadanie bez nazwy'}</span>
          {task.notes && <span className="block whitespace-pre-wrap break-words text-xs font-normal text-text-secondary">{task.notes}</span>}
          <span className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-normal text-text-muted">
            <span>{project?.name ?? (task.section_id ? 'Niedostępna sekcja' : 'Skrzynka')}</span>
            {(category || task.category) && <span>{category?.label ?? task.category}</span>}
            <span>{task.due_date ? `Plan: ${formatShortDateWarsaw(task.due_date)}` : 'Bez daty'}</span>
            {task.deadline_date && <span>Termin: {formatShortDateWarsaw(task.deadline_date)}</span>}
          </span>
        </span>
        <ChevronDown size={16} className={expanded ? 'shrink-0 rotate-180 text-text-muted' : 'shrink-0 text-text-muted'} aria-hidden="true" />
      </Button>

      {expanded && (
        <div id={fieldsId} className="grid gap-3 rounded-xl bg-surface-2 p-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-medium text-text-secondary sm:col-span-2">
            <span>Nazwa zadania</span>
            <ControlInput value={task.title} onChange={(e) => onChange({ title: e.target.value })} className={fieldClass} />
          </label>
          <label className="space-y-1 text-xs font-medium text-text-secondary sm:col-span-2">
            <span>Notatka</span>
            <ControlTextarea value={task.notes ?? ''} rows={2} className={fieldClass}
              onChange={(e) => onChange({ notes: e.target.value || null })} />
          </label>
          <label className="min-w-0 space-y-1 text-xs font-medium text-text-secondary">
            <span>Zaplanowany dzień</span>
            <ControlInput type="date" max={task.deadline_date ?? undefined} value={task.due_date ?? ''}
              onChange={(e) => setDay(e.target.value || null)} className={fieldClass} />
          </label>
          <label className="min-w-0 space-y-1 text-xs font-medium text-text-secondary">
            <span>Termin końcowy</span>
            <ControlInput type="date" min={task.due_date ?? undefined} value={task.deadline_date ?? ''}
              onChange={(e) => onChange({ deadline_date: e.target.value || null })} className={fieldClass} />
          </label>
          <label className="space-y-1 text-xs font-medium text-text-secondary">
            <span>Sekcja</span>
            <ControlSelect native value={task.section_id ?? ''} className={fieldClass}
              onChange={(e) => onChange({ section_id: e.target.value || null })}>
              <option value="">Skrzynka</option>
              {task.section_id && !project && <option value={task.section_id}>Niedostępna sekcja</option>}
              {sections.map((section) => <option key={section.id} value={section.id}>{section.name}</option>)}
            </ControlSelect>
          </label>
          <label className="space-y-1 text-xs font-medium text-text-secondary">
            <span>Kategoria</span>
            <ControlSelect native value={task.category ?? ''} className={fieldClass}
              onChange={(e) => onChange({ category: e.target.value || null })}>
              <option value="">Bez kategorii</option>
              {task.category && !category && <option value={task.category}>{task.category}</option>}
              {LIFE_SPHERES.map((sphere) => <option key={sphere.id} value={sphere.id}>{sphere.label}</option>)}
            </ControlSelect>
          </label>
          {(task.recurrence && !task.due_date || task.deadline_date && task.due_date && task.deadline_date < task.due_date) && (
            <p className="text-xs text-danger sm:col-span-2">
              {task.recurrence && !task.due_date ? 'Zadanie cykliczne wymaga zaplanowanego dnia.' : 'Termin nie może wypadać przed zaplanowanym dniem.'}
            </p>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1">
        {closed ? (
          <span className={task.status === 'done' ? 'text-xs font-medium text-success' : 'text-xs font-medium text-text-secondary'}>
            {task.status === 'done' ? 'Oznaczone jako zrobione' : 'Oznaczone do odpuszczenia'}
          </span>
        ) : (
          <>
            <Button variant="ghost" size="sm" icon={<Check size={14} />} onClick={() => onChange({ status: 'done' })}>Zrobione</Button>
            <Button variant="ghost" size="sm" icon={<MinusCircle size={14} />} onClick={() => onChange({ status: 'dropped' })}>Odpuść</Button>
          </>
        )}
        {changed && <Button variant="ghost" size="sm" icon={<RotateCcw size={14} />} onClick={onReset}>Cofnij zmiany</Button>}
      </div>
    </li>
  );
}
