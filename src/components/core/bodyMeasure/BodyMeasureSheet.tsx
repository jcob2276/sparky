import { useState } from 'react';
import { Camera, Check } from 'lucide-react';
import Sheet from '../../ui/Sheet';
import Button from '../../ui/Button';
import { ControlInput } from '../../ui/ControlPrimitives';
import { notify } from '../../../lib/notify';
import { MEASURE_GUIDES, type MeasureKey } from '../../../lib/health/measureGuides';
import type { BodyEntryInput } from '../../../lib/health/bodyRemindersApi';
import { tapeProgress, type BodyReminderKind, type BodyReminderRow } from '../../../lib/health/bodyReminders';
import MeasureHelp from './MeasureHelp';

const FIELDS_FOR: Record<BodyReminderKind, MeasureKey[]> = {
  weight: ['weight', 'waist'],
  tape: ['chest', 'belly', 'hips', 'neck', 'biceps_l', 'thigh', 'calf'],
};
const TITLE: Record<BodyReminderKind, string> = { weight: 'Waga i talia', tape: 'Obwody ciała' };
const EMPTY: BodyEntryInput = { weight: '', waist: '', neck: '', chest: '', belly: '', hips: '', thigh: '', biceps_l: '', calf: '' };

function prefillFromRow(row: BodyReminderRow | null | undefined): BodyEntryInput {
  if (!row) return EMPTY;
  return {
    weight: row.weight != null ? String(row.weight) : '',
    waist: row.waist != null ? String(row.waist) : '',
    neck: row.neck != null ? String(row.neck) : '',
    chest: row.chest != null ? String(row.chest) : '',
    belly: row.belly != null ? String(row.belly) : '',
    hips: row.hips != null ? String(row.hips) : '',
    thigh: row.thigh != null ? String(row.thigh) : '',
    biceps_l: row.biceps_l != null ? String(row.biceps_l) : '',
    calf: row.calf != null ? String(row.calf) : '',
  };
}

interface Props {
  kind: BodyReminderKind | null;
  todayRow?: BodyReminderRow | null;
  onClose: () => void;
  onSave: (input: BodyEntryInput, photoFile?: File | null) => Promise<boolean>;
}

/** Szybki wpis pomiarów prosto z ekranu Dziś; obwody zapisują się partiami i wymagają kompletu + zdjęcia. */
export default function BodyMeasureSheet({ kind, todayRow, onClose, onSave }: Props) {
  const [values, setValues] = useState<BodyEntryInput>(() => prefillFromRow(todayRow));
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  // Reset formularza przy otwarciu innego rodzaju pomiaru lub nowych danych dnia (w trakcie renderu, bez efektu).
  const [shownFor, setShownFor] = useState({ kind, todayRow });
  if (shownFor.kind !== kind || shownFor.todayRow !== todayRow) {
    setShownFor({ kind, todayRow });
    if (kind !== null) {
      setValues(prefillFromRow(todayRow));
      setPhotoFile(null);
    }
  }

  const keys = kind ? FIELDS_FOR[kind] : [];
  const filled = keys.some((key) => values[key].trim() !== '');
  const canSave = filled || (kind === 'tape' && photoFile !== null);

  const savedProgress = tapeProgress(todayRow);
  const formFilledCount = FIELDS_FOR.tape.filter((k) => values[k].trim() !== '' && Number(values[k]) > 0).length;
  const hasAnyPhoto = Boolean(photoFile || savedProgress.hasPhoto);

  const close = () => {
    setValues(EMPTY);
    setPhotoFile(null);
    onClose();
  };

  const save = async () => {
    setSaving(true);
    try {
      if (await onSave(values, photoFile)) {
        const allDone = kind !== 'tape' || (formFilledCount === FIELDS_FOR.tape.length && hasAnyPhoto);
        notify(allDone ? 'Zapisano komplet pomiarów.' : 'Zapisano część pomiarów — dokończ resztę później.', 'success');
        close();
      } else {
        notify('Podaj przynajmniej jeden pomiar lub zdjęcie.', 'error');
      }
    } catch {
      notify('Nie udało się zapisać pomiaru.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet open={kind !== null} onOpenChange={(open) => { if (!open) close(); }} title={kind ? TITLE[kind] : ''} side="bottom" compact>
      <div className="space-y-4 pb-4">
        {kind === 'tape' && (
          <div className="flex items-center justify-between rounded-xl bg-surface-2/60 px-3 py-2 text-2xs font-semibold text-text-secondary">
            <span>Pomiary: {formFilledCount}/{FIELDS_FOR.tape.length}</span>
            <span className={hasAnyPhoto ? 'text-success' : 'text-warning'}>
              Zdjęcie: {hasAnyPhoto ? '✓ gotowe' : 'brak'}
            </span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          {keys.map((key) => (
            <div key={key} className="space-y-1">
              <span className="flex items-center gap-1 text-2xs font-bold tracking-wide text-text-muted">
                {MEASURE_GUIDES[key].label} <MeasureHelp measure={key} />
              </span>
              <div className="relative">
                <ControlInput
                  type="text"
                  inputMode="decimal"
                  value={values[key]}
                  onChange={(event) => setValues((prev) => ({ ...prev, [key]: event.target.value.replace(',', '.') }))}
                  placeholder="--"
                  className="w-full rounded-xl border border-border-custom bg-surface px-3 py-2 text-sm font-semibold text-text-primary outline-none focus:border-primary/50"
                />
                <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-2xs font-bold text-text-muted">{key === 'weight' ? 'kg' : 'cm'}</span>
              </div>
            </div>
          ))}
        </div>

        {kind === 'tape' && (
          <div className="space-y-1.5 rounded-xl border border-border-custom bg-surface-2/40 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-text-primary">
                <Camera size={14} className="text-primary" /> Zdjęcie sylwetki
              </span>
              {savedProgress.hasPhoto && !photoFile && (
                <span className="inline-flex items-center gap-1 text-2xs font-semibold text-success">
                  <Check size={12} /> Przesłano dziś
                </span>
              )}
            </div>
            <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-dashed border-border-custom bg-surface px-3 py-2 text-xs text-text-secondary hover:border-primary/50">
              <span className="truncate">
                {photoFile ? photoFile.name : savedProgress.hasPhoto ? 'Zmień zdjęcie (opcjonalnie)' : 'Dodaj zdjęcie z aparatu lub galerii'}
              </span>
              <ControlInput
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>
        )}

        <Button onClick={() => void save()} disabled={!canSave || saving} className="w-full">
          {saving ? 'Zapisuję…' : 'Zapisz'}
        </Button>

        {kind === 'tape' && (
          <p className="text-center text-2xs text-text-muted">
            Możesz zapisywać partiami — przypomnienie zniknie dopiero po wpisaniu wszystkich 7 obwodów i przesłaniu zdjęcia.
          </p>
        )}
      </div>
    </Sheet>
  );
}
