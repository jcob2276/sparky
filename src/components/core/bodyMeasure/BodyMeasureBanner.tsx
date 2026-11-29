import { useState } from 'react';
import { Ruler, Scale } from 'lucide-react';
import { Pressable } from '../../ui/ControlPrimitives';
import { useBodyReminders, useSaveBodyEntry } from '../../../lib/health/bodyRemindersApi';
import { isActionable, tapeProgress, type BodyReminder, type BodyReminderKind, type BodyReminderRow } from '../../../lib/health/bodyReminders';
import BodyMeasureSheet from './BodyMeasureSheet';

const LABEL: Record<BodyReminderKind, string> = { weight: 'Waga i talia', tape: 'Obwody ciała' };

function ageText(item: BodyReminder): string {
  if (item.ageDays === null) return 'Jeszcze nic nie wpisano.';
  return item.ageDays === 0 ? 'Wpisane dziś.' : `Ostatni wpis ${item.ageDays} dni temu.`;
}

function Row({ item, todayRow, onOpen }: { item: BodyReminder; todayRow?: BodyReminderRow | null; onOpen: () => void }) {
  const overdue = item.state === 'overdue';
  const Icon = item.kind === 'weight' ? Scale : Ruler;
  const progress = item.kind === 'tape' ? tapeProgress(todayRow) : null;
  const hasPartial = Boolean(progress && (progress.filledCount > 0 || progress.hasPhoto));
  return (
    <div
      role={overdue ? 'alert' : undefined}
      className={`flex items-center gap-3 rounded-[var(--radius-grouped)] border p-3.5 ${
        overdue ? 'border-danger/30 bg-danger/5' : 'border-warning/40 bg-warning/10'
      }`}
    >
      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${overdue ? 'bg-danger/20 text-danger' : 'bg-warning/20 text-warning'}`}>
        <Icon size={17} aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <p className={`text-sm font-semibold ${overdue ? 'text-danger' : 'text-text-primary'}`}>
          {LABEL[item.kind]}
        </p>
        <p className="text-xs text-text-secondary">
          {hasPartial && progress
            ? `Wpisano dziś ${progress.filledCount}/${progress.totalCount} · ${progress.hasPhoto ? 'zdjęcie ✓' : 'brak zdjęcia'}`
            : `${overdue ? 'Po terminie' : 'Do wpisania dziś'} · ${ageText(item)}`}
        </p>
      </div>
      <Pressable
        type="button"
        onClick={onOpen}
        aria-label={`Wpisz pomiar: ${LABEL[item.kind]}`}
        className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold active:scale-95 ${overdue ? 'bg-danger text-on-accent' : 'bg-primary text-on-accent'}`}
      >
        Wpisz
      </Pressable>
    </div>
  );
}

/** Na Dziś: spokojne przypomnienie w dniu terminu, a po jego przekroczeniu oznaczenie zaległości aż do wpisu. */
export default function BodyMeasureBanner({ userId }: { userId: string }) {
  const { reminders, rows, todayRow, loading } = useBodyReminders(userId);
  const save = useSaveBodyEntry(userId, rows);
  const [open, setOpen] = useState<BodyReminderKind | null>(null);
  const actionable = reminders.filter(isActionable);
  if (loading || actionable.length === 0) return null;
  return (
    <>
      <div className="grid gap-2">
        {actionable.map((item) => <Row key={item.kind} item={item} todayRow={todayRow} onOpen={() => setOpen(item.kind)} />)}
      </div>
      <BodyMeasureSheet kind={open} todayRow={todayRow} onClose={() => setOpen(null)} onSave={save} />
    </>
  );
}
