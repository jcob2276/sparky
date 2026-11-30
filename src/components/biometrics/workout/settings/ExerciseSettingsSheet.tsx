import { useState } from 'react';
import { Pin } from 'lucide-react';
import Sheet from '../../../ui/Sheet';
import Button from '../../../ui/Button';
import { ControlTextarea } from '../../../ui/ControlPrimitives';
import { notify } from '../../../../lib/notify';
import { readTreningPreferences } from '../../../../lib/health/treningPreferences';
import {
  readExerciseSettings,
  withAlternative,
  withoutAlternative,
  type ExerciseSettings,
} from '../../../../lib/health/exerciseSettings';
import { saveExerciseSettings } from '../../../../lib/health/exerciseSettingsApi';
import { defaultRestSeconds } from '../../live/liveWorkoutUtils';
import { useExerciseHistory } from '../workoutUtils';
import ExerciseSettingsHero from './ExerciseSettingsHero';
import ExerciseRestStepper from './ExerciseRestStepper';
import ExerciseAlternativesEditor from './ExerciseAlternativesEditor';
import ExerciseLoadSettings from './ExerciseLoadSettings';

interface Props {
  /** Nazwa edytowanego ćwiczenia; null = okno zamknięte. */
  name: string | null;
  userId: string | undefined;
  onClose: () => void;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className="px-1 text-2xs font-bold text-text-muted">{title}</h3>
      <div className="rounded-2xl border border-border-custom bg-surface p-3">{children}</div>
    </section>
  );
}

function SettingsForm({ name, userId, onClose }: { name: string; userId: string | undefined; onClose: () => void }) {
  const [draft, setDraft] = useState<ExerciseSettings>(() => ({ ...readExerciseSettings(name), name }));
  const [saving, setSaving] = useState(false);
  const { lastSession, lastSessionDate, allTimeBest1RM } = useExerciseHistory(name, userId);
  const globalRest = readTreningPreferences().defaultRestSeconds;
  const fallbackRest = globalRest > 0 ? globalRest : defaultRestSeconds(name);

  const save = async () => {
    if (!userId) return;
    setSaving(true);
    try {
      await saveExerciseSettings(userId, draft);
      notify('Zapisano ustawienia ćwiczenia', 'success');
      onClose();
    } catch {
      notify('Nie udało się zapisać. Zmiany są na tym telefonie, spróbuj ponownie.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 pb-2">
      <ExerciseSettingsHero name={name} best1RM={allTimeBest1RM} lastSession={lastSession} lastSessionDate={lastSessionDate} />
      <Section title="Przerwa">
        <ExerciseRestStepper value={draft.restSeconds} fallback={fallbackRest} onChange={(restSeconds) => setDraft((d) => ({ ...d, restSeconds }))} />
      </Section>
      <Section title="Przypięta notatka">
        <label className="flex items-start gap-2">
          <Pin size={15} className="mt-2.5 shrink-0 text-primary" aria-hidden="true" />
          <ControlTextarea
            value={draft.note}
            maxLength={500}
            rows={3}
            onChange={(event) => setDraft((d) => ({ ...d, note: event.target.value }))}
            placeholder="np. chwyt mieszany, pas od 140 kg, łokcie pod sztangą"
            aria-label="Przypięta notatka"
            className="min-h-20 w-full resize-none bg-transparent py-2 text-sm text-text-primary"
          />
        </label>
      </Section>
      <Section title="Zamienniki">
        <ExerciseAlternativesEditor
          self={name}
          value={draft.alternatives}
          onAdd={(alt) => setDraft((d) => ({ ...d, alternatives: withAlternative(d.alternatives, name, alt) }))}
          onRemove={(alt) => setDraft((d) => ({ ...d, alternatives: withoutAlternative(d.alternatives, alt) }))}
        />
      </Section>
      <Section title="Liczenie ciężaru">
        <ExerciseLoadSettings
          splitLoad={draft.splitLoad}
          baseWeightKg={draft.baseWeightKg}
          onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))}
        />
      </Section>
      <div className="flex gap-2 pt-1">
        <Button variant="secondary" onClick={onClose} className="flex flex-1">Anuluj</Button>
        <Button onClick={() => void save()} loading={saving} disabled={!userId} className="flex flex-1">Zapisz</Button>
      </div>
    </div>
  );
}

/** Okno ustawień ćwiczenia: liczby z historii, własna przerwa, przypięta notatka i zamienniki. */
export default function ExerciseSettingsSheet({ name, userId, onClose }: Props) {
  return (
    <Sheet open={name !== null} onOpenChange={(open) => { if (!open) onClose(); }} side="bottom" compact title={name ?? ''}>
      {name && <SettingsForm key={name} name={name} userId={userId} onClose={onClose} />}
    </Sheet>
  );
}
