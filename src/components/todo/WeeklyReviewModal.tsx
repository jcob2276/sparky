import Button from '../ui/Button';
import { notify } from '../../lib/notify';
import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { format, parseISO, startOfWeek } from 'date-fns';
import { formatLongDateWarsaw, formatWeekdayWarsaw, getTodayWarsaw, shiftDateStr } from '../../lib/date';
import { listTodoSections, listTodoItems, logTaskReviewCompleted, type TodoItemRow, type TodoItemUpdate, type TodoSectionRow } from '../../lib/todo/todo';
import { listRecentStreamEntries, updateStreamEntryContent, deleteStreamEntry, type StreamEntry } from '../../lib/behavior/streamReview';
import { listWeeklyPredictions, resolveCustomPrediction, createCustomPrediction, type Prediction } from '../../lib/predictionsApi';
import Skeleton from '../ui/Skeleton';
import Modal from '../ui/Modal';
import { useQueryClient } from '@tanstack/react-query';
import { goalSpineKeys, todoKeys } from '../../lib/queryKeys';
import { fetchTaskReviewRecap, saveTaskReviewChanges } from '../../lib/todo/weeklyTaskReview';
import { useUserId } from '../../store/useStore';

import { WeeklyReviewContext, WeeklyReviewContextType, type WeeklyAiRecap } from './weekly/context/WeeklyReviewContext';
import WeeklyReviewInboxTriage from './weekly/WeeklyReviewInboxTriage';
import WeeklyReviewSectionAudit from './weekly/WeeklyReviewSectionAudit';
import WeeklyReviewStreamReview from './weekly/WeeklyReviewStreamReview';
import WeeklyReviewPredictions from './weekly/WeeklyReviewPredictions';
import WeeklyReviewSynthesis from './weekly/WeeklyReviewSynthesis';
import WeeklyReviewSuccess from './weekly/WeeklyReviewSuccess';

import WeeklyReviewFooter from './weekly/components/WeeklyReviewFooter';

interface Props {
  onClose: () => void;
  onFinished?: () => void;
  aboveFullscreen?: boolean;
}

export default function WeeklyReviewModal({ onClose, onFinished, aboveFullscreen = false }: Props) {
  const userId = useUserId();
  const today = getTodayWarsaw();
  const queryClient = useQueryClient();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);

  const [sections, setSections] = useState<TodoSectionRow[]>([]);
  const [items, setItems] = useState<TodoItemRow[]>([]);

  const [streamEntries, setStreamEntries] = useState<StreamEntry[]>([]);
  const [editingStreamId, setEditingStreamId] = useState<string | null>(null);
  const [editingStreamText, setEditingStreamText] = useState('');

  const [pendingUpdates, setPendingUpdates] = useState<Record<string, TodoItemUpdate>>({});
  const [selectedSectionId, setSelectedSectionId] = useState<string>();

  const [weeklyNote, setWeeklyNote] = useState('');
  const [aiRecap, setAiRecap] = useState<WeeklyAiRecap>(null);

  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [newPredictionText, setNewPredictionText] = useState('');
  const [newPredictionConfidence, setNewPredictionConfidence] = useState(0.8);
  const [stagedPredictions, setStagedPredictions] = useState<{ metric: string; value: number }[]>([]);

  useEffect(() => {
    if (!userId) return;
    (async () => {
      setLoading(true);
      try {
        const secData = await listTodoSections(userId);
        setSections(secData);

        const allItems = (await listTodoItems(userId)).filter((item) => item.status === 'open');
        setItems(allItems);

        setStreamEntries(await listRecentStreamEntries(userId));

        const weekStart = format(startOfWeek(parseISO(today), { weekStartsOn: 1 }), 'yyyy-MM-dd');
        setAiRecap(await fetchTaskReviewRecap(userId, weekStart) as WeeklyAiRecap);

        const preds = await listWeeklyPredictions(userId, weekStart);
        setPredictions(preds);
      } catch (err: unknown) { console.warn('[WeeklyReviewModal] Failed to load weekly review or predictions:', err); } finally {
        setLoading(false);
      }
    })();
  }, [userId, today]);

  const stageUpdate = (itemId: string, patch: TodoItemUpdate) => {
    setPendingUpdates((prev) => ({
      ...prev,
      [itemId]: { ...prev[itemId], ...patch },
    }));
  };

  const resetTaskUpdate = (itemId: string) => setPendingUpdates(({ [itemId]: _discarded, ...rest }) => rest);

  const getStagedItem = (item: TodoItemRow): TodoItemRow => ({ ...item, ...pendingUpdates[item.id] });
  const activeSectionIds = new Set(items.flatMap((item) => [item.section_id, getStagedItem(item).section_id]));
  const activeSections = sections.filter(({ id }) => activeSectionIds.has(id));
  const currentSectionIdx = Math.max(0, activeSections.findIndex(({ id }) => id === selectedSectionId));
  const setCurrentSectionIdx = (idx: number) => setSelectedSectionId(activeSections[idx]?.id);
  const knownSections = new Set(sections.map(({ id }) => id));
  const isInbox = (id: string | null) => !id || !knownSections.has(id);
  const inboxItems = items.filter((item) => isInbox(item.section_id) || isInbox(getStagedItem(item).section_id));

  const startEditStream = (entry: StreamEntry) => {
    setEditingStreamId(entry.id);
    setEditingStreamText(entry.content || '');
  };

  const saveEditStream = async () => {
    if (!editingStreamId) return;
    const id = editingStreamId;
    const content = editingStreamText.trim();
    setEditingStreamId(null);
    if (!content) return;
    setStreamEntries((prev) => prev.map((e) => (e.id === id ? { ...e, content } : e)));
    try {
      await updateStreamEntryContent(id, content);
    } catch (err: unknown) { notify('Nie udało się zapisać edycji wpisu.', 'error'); console.warn('[WeeklyReviewModal] Failed to update stream entry content:', err); }
  };

  const handleDeleteStream = async (id: string) => {
    setStreamEntries((prev) => prev.filter((e) => e.id !== id));
    try {
      await deleteStreamEntry(id);
    } catch (err: unknown) { notify('Nie udało się usunąć wpisu z osi.', 'error'); console.warn('[WeeklyReviewModal] Failed to delete stream entry:', err); }
  };

  const handleResolveCustom = async (id: string, value: number) => {
    try {
      await resolveCustomPrediction(id, value);
      setPredictions((prev) =>
        prev.map((p) =>
          p.id === id
            ? {
                ...p,
                status: 'resolved',
                actual_value: value,
                error_value: Math.pow(p.predicted_value - value, 2),
              }
            : p
        )
      );
    } catch (err: unknown) { notify('Nie udało się rozstrzygnąć prognozy.', 'error'); console.warn('[WeeklyReviewModal] Failed to resolve custom prediction:', err); }
  };

  const handleCreateCustomPred = async () => {
    if (!userId || !newPredictionText.trim()) return;
    const nextSundayStr = shiftDateStr(today, 7);
    try {
      await createCustomPrediction(userId, nextSundayStr, newPredictionText.trim(), newPredictionConfidence);
      const weekStart = format(startOfWeek(parseISO(today), { weekStartsOn: 1 }), 'yyyy-MM-dd');
      setPredictions(await listWeeklyPredictions(userId, weekStart));
      setNewPredictionText('');
      setNewPredictionConfidence(0.8);
    } catch (err: unknown) { notify('Nie udało się utworzyć prognozy.', 'error'); console.warn('[WeeklyReviewModal] Failed to create custom prediction:', err); }
  };

  const handleFinishReview = async () => {
    if (!userId || saving) return;
    setSaving(true);
    try {
      await saveTaskReviewChanges(items, pendingUpdates);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: todoKeys.all }),
        queryClient.invalidateQueries({ queryKey: goalSpineKeys.all }),
      ]);

      await logTaskReviewCompleted(userId, weeklyNote.trim());

      const nextSundayStr = shiftDateStr(today, 7);

      await Promise.all(
        stagedPredictions.map((pred) =>
          createCustomPrediction(userId, nextSundayStr, pred.metric, pred.value)
        )
      );

      if (onFinished) onFinished();
      setStep(6);
    } catch (err: unknown) { notify(err instanceof Error ? err.message : 'Nie udało się zapisać przeglądu.', 'error'); console.warn('[WeeklyReviewModal] Failed to finish review:', err); } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Modal isOpen={true} onClose={onClose} showCloseButton={false} padding="p-6" size="xs" overlayClassName="z-[var(--ds-arbitrary-60)]" closeOnBackdropClick={false}>
        <div className="flex flex-col items-center gap-3">
          <Skeleton variant="card" lines={3} className="w-full" />
          <span className="text-sm font-medium text-text-muted">Wczytywanie przeglądu tygodnia…</span>
        </div>
      </Modal>
    );
  }

  const contextValue: WeeklyReviewContextType = {
    userId,
    today,
    saving,
    setSaving,
    step,
    setStep,
    sections,
    inboxItems,
    sectionItems: items,
    streamEntries,
    setStreamEntries,
    editingStreamId,
    setEditingStreamId,
    editingStreamText,
    setEditingStreamText,
    pendingUpdates,
    setPendingUpdates,
    currentSectionIdx,
    setCurrentSectionIdx,
    weeklyNote,
    setWeeklyNote,
    aiRecap,
    predictions,
    setPredictions,
    newPredictionText,
    setNewPredictionText,
    newPredictionConfidence,
    setNewPredictionConfidence,
    stagedPredictions,
    setStagedPredictions,
    stageUpdate,
    resetTaskUpdate,
    getStagedItem,
    activeSections,
    startEditStream,
    saveEditStream,
    handleDeleteStream,
    handleResolveCustom,
    handleCreateCustomPred,
    handleFinishReview,
  };

  return (
    <WeeklyReviewContext.Provider value={contextValue}>
      <Modal
        isOpen={true}
        onClose={onClose}
        showCloseButton={false}
        padding="p-0"
        overflowY={false}
        size="lg"
        overlayClassName={`${aboveFullscreen ? 'z-[calc(var(--z-fullscreen)+1)]' : 'z-[var(--ds-arbitrary-60)]'} p-0 flex-col justify-end sm:justify-center sm:p-4`}
        className="rounded-t-3xl sm:rounded-2xl bg-background border border-border-custom/60 shadow-2xl flex flex-col max-h-[var(--ds-h-85vh)] sm:max-h-[var(--ds-h-640px)] overflow-hidden"
      >
        <div className="p-4 border-b border-border-custom/20 flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-base font-semibold text-text-primary">Tygodniowy Przegląd Zadań</h2>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-xs font-semibold text-text-muted">{formatWeekdayWarsaw(today)}, {formatLongDateWarsaw(today)}</span>
              {step < 6 && <span className="text-2xs font-bold px-1.5 py-0.5 rounded bg-primary/10 text-primary">Krok {step} z 5</span>}
            </div>
          </div>
          <Button onClick={onClose} aria-label="Zamknij przegląd" disabled={saving} variant="ghost" icon={<X size={18} />} className="p-1.5" />
        </div>

        {step < 6 && (
          <div className="grid grid-cols-5 h-1 bg-border-custom/20 shrink-0">
            <div className={`h-full ui-interactive duration-[var(--motion-slow)] ${step >= 1 ? 'bg-primary' : 'bg-transparent'}`} />
            <div className={`h-full ui-interactive duration-[var(--motion-slow)] ${step >= 2 ? 'bg-primary' : 'bg-transparent'}`} />
            <div className={`h-full ui-interactive duration-[var(--motion-slow)] ${step >= 3 ? 'bg-primary' : 'bg-transparent'}`} />
            <div className={`h-full ui-interactive duration-[var(--motion-slow)] ${step >= 4 ? 'bg-primary' : 'bg-transparent'}`} />
            <div className={`h-full ui-interactive duration-[var(--motion-slow)] ${step >= 5 ? 'bg-primary' : 'bg-transparent'}`} />
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          {step === 1 && <WeeklyReviewInboxTriage />}
          {step === 2 && <WeeklyReviewSectionAudit />}
          {step === 3 && <WeeklyReviewStreamReview />}
          {step === 4 && <WeeklyReviewPredictions />}
          {step === 5 && <WeeklyReviewSynthesis />}
          {step === 6 && <WeeklyReviewSuccess />}
        </div>

        <WeeklyReviewFooter onClose={onClose} />
      </Modal>
    </WeeklyReviewContext.Provider>
  );
}
