import { useState, useRef, useEffect, useMemo } from 'react';
import type { Database } from '../../../lib/database.types';
import { usePersistentDraft } from '../../../hooks/usePersistentDraft';
import { matchSectionByTag, parseTodoQuickInput } from '../../../lib/todo/todoParser';
import { combineDateTimeWarsawISO } from '../../../lib/date';
import { createTodoItem, updateTodoItem, uploadAttachment } from '../../../lib/todo/todo';
import { notify } from '../../../lib/notify';
import { parseTodoBraindump } from '../../../lib/todo/braindumpApi';
import { errorMessage } from '../../../lib/errorMessage';

type TodoItemRow = Database['public']['Tables']['todo_items']['Row'];

interface UseTodoQuickCaptureProps {
  userId: string;
  activeFilterSection: string | null;
  setItems: (updater: TodoItemRow[] | ((prev: TodoItemRow[]) => TodoItemRow[])) => void;
  setError: (err: string | null) => void;
  classifyInBackground: (item: TodoItemRow) => void;
}

export interface AddTodoOptions {
  /** Keep the capture modal open (and its section/date context) so the next task can be typed at once. */
  keepOpen?: boolean;
  /** Sections used to resolve a typed `#sekcja` into a section. */
  sections?: ReadonlyArray<{ id: string; name: string }>;
  /** Place typed in the add row; saved on the new task right after it is created. */
  location?: string;
  /** Photo taken in the add row; attached to the new task once it exists. */
  photo?: File;
}

export const EMPTY_FORM = {
  title: '', notes: '', priority: 'normal', tagsText: '', due_date: '', deadline_date: '',
  recurrence: '', section_id: '', scheduled_time: '', reminder_at: '',
};
const DOUBLE_SUBMIT_WINDOW_MS = 300;
let tempCounter = 0;

export function useTodoQuickCapture({
  userId,
  activeFilterSection,
  setItems,
  setError,
  classifyInBackground,
}: UseTodoQuickCaptureProps) {
  // Persisted quick-add draft
  const [form, setForm] = usePersistentDraft(
    userId ? `vanguard_todo_quickadd_draft_${userId}` : null,
    EMPTY_FORM,
  );

  const [isExpanded, setIsExpanded] = useState(false);
  const quickCaptureRef = useRef<HTMLDivElement>(null);
  const lastSubmitRef = useRef(0);

  const parsedInput = useMemo(() => parseTodoQuickInput(form.title), [form.title]);

  const formTitleRef = useRef('');
  useEffect(() => {
    formTitleRef.current = form.title;
  }, [form.title]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (quickCaptureRef.current && !quickCaptureRef.current.contains(e.target as Node)) {
        if (formTitleRef.current.trim() === '') {
          setIsExpanded(false);
        }
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const addItem = (options: AddTodoOptions = {}) => {
    const title = parsedInput.title || form.title.trim();
    if (!title) return;
    // Guards against a double Enter / click landing before the cleared draft re-renders.
    const submittedAt = Date.now();
    if (submittedAt - lastSubmitRef.current < DOUBLE_SUBMIT_WINDOW_MS) return;
    lastSubmitRef.current = submittedAt;
    const submittedForm = form;

    const priority = parsedInput.priority || form.priority;
    const due_date = parsedInput.due_date || form.due_date || null;
    const deadline_date = parsedInput.deadline_date || form.deadline_date || null;
    const duration_minutes = parsedInput.duration_minutes ?? null;
    const sectionMatch = matchSectionByTag(parsedInput.tags, options.sections ?? []);
    const section_id = sectionMatch.sectionId || form.section_id || activeFilterSection || null;
    const notes = form.notes || null;
    const tags = [...new Set([
      ...sectionMatch.tags,
      ...form.tagsText.split(',').map((tag) => tag.trim()).filter(Boolean),
    ])];
    const tagsText = tags.join(',');
    const recurrence = parsedInput.recurrence || form.recurrence || null;
    const scheduledTimeHHMM = parsedInput.scheduled_time || form.scheduled_time || null;
    const scheduled_time =
      scheduledTimeHHMM && due_date
        ? combineDateTimeWarsawISO(due_date, scheduledTimeHHMM)
        : null;
    const reminder_at = form.reminder_at || (scheduled_time ? scheduled_time : null);
    const location = options.location?.trim().slice(0, 200) || null;
    // Optimistic insert
    const tempId = `__temp_${Date.now()}_${tempCounter++}`;
    const optimistic: TodoItemRow = {
      id: tempId,
      user_id: userId,
      title,
      notes,
      priority,
      deadline_date,
      due_date,
      section_id,
      recurrence,
      recurrence_origin_id: null,
      tags,
      status: 'open',
      parent_task_id: null,
      ai_bucket: null,
      ai_classified_at: null,
      sort_order: 0,
      created_at: new Date().toISOString(),
      completed_at: null,
      updated_at: new Date().toISOString(),
      is_milestone: false,
      project_id: null,
      reminder_at,
      reminder_sent: false,
      scheduled_time,
      duration_minutes,
      is_important: false,
      category: null,
      location_name: location,
    };

    setItems((prev) => [optimistic, ...prev]);
    setForm(options.keepOpen
      ? { ...EMPTY_FORM, section_id: submittedForm.section_id, due_date: submittedForm.due_date }
      : EMPTY_FORM);
    if (!options.keepOpen) setIsExpanded(false);

    createTodoItem(userId, {
      title,
      notes: notes || undefined,
      priority,
      due_date: due_date || undefined,
      deadline_date: deadline_date || undefined,
      duration_minutes: duration_minutes || undefined,
      section_id: section_id || undefined,
      recurrence: recurrence || undefined,
      tagsText,
      scheduled_time: scheduled_time || undefined,
      reminder_at: reminder_at || undefined,
    })
      .then(async (newItem) => {
        let created = newItem;
        if (location) {
          try {
            await updateTodoItem(newItem.id, { location_name: location });
            created = { ...newItem, location_name: location };
          } catch { notify('Nie udało się zapisać miejsca.', 'error'); }
        }
        setItems((prev) => prev.map((i) => (i.id === tempId ? created : i)));
        if (options.photo) {
          uploadAttachment(userId, newItem.id, options.photo).catch(() => notify('Nie udało się wgrać zdjęcia.', 'error'));
        }
        if (!due_date && priority === 'normal') classifyInBackground(created);
      })
      .catch((err: unknown) => {
        setItems((prev) => prev.filter((i) => i.id !== tempId));
        // Give the text back so a failed save never loses what was typed.
        setForm((current) => (current.title.trim() ? current : submittedForm));
        setError(errorMessage(err));
      });
  };

  /** Rozpisuje dyktando/monolog przez AI na zadania i dodaje je na listę. Zwraca liczbę dodanych. */
  const addBrainDump = async (text: string, sections: ReadonlyArray<{ id: string; name: string }>): Promise<number> => {
    const tasks = await parseTodoBraindump(text, sections);
    const created: TodoItemRow[] = [];
    for (const task of tasks) {
      const scheduled_time = task.scheduled_time && task.due_date
        ? combineDateTimeWarsawISO(task.due_date, task.scheduled_time)
        : null;
      try {
        created.push(await createTodoItem(userId, {
          title: task.title,
          notes: task.notes || undefined,
          priority: task.priority,
          is_important: task.is_important,
          due_date: task.due_date || undefined,
          scheduled_time: scheduled_time || undefined,
          reminder_at: scheduled_time || undefined,
          section_id: task.section_id || undefined,
        }));
      } catch (err: unknown) {
        setError(errorMessage(err));
      }
    }
    if (created.length) setItems((prev) => [...created.reverse(), ...prev]);
    return created.length;
  };

  return {
    addBrainDump,
    form,
    setForm,
    isExpanded,
    setIsExpanded,
    quickCaptureRef,
    parsedInput,
    addItem,
  };
}
