import type { Json } from '../database.types';
import { supabase } from '../supabase';
import { unwrapMaybe } from '../supabaseUtils';
import { setTodoStatus, updateTodoItem, type TodoItemRow, type TodoItemUpdate } from './todo';
import { normalizeTodoSchedule } from './todoIntegrity';

export async function fetchTaskReviewRecap(userId: string, weekStart: string) {
  const review = unwrapMaybe<{ ai_recap: Json | null }>(await supabase.from('weekly_reviews').select('ai_recap')
    .eq('user_id', userId).eq('week_start', weekStart).maybeSingle());
  return review?.ai_recap ?? null;
}

export async function saveTaskReviewChanges(items: TodoItemRow[], updates: Record<string, TodoItemUpdate>) {
  const changed = items.flatMap((item) => {
    const patch = updates[item.id];
    if (!patch) return [];
    normalizeTodoSchedule({ ...item, ...patch });
    return [{ item, patch }];
  });

  // Preserve the usual status path for KPI updates and recurring tasks.
  const results = await Promise.allSettled(changed.map(async ({ item, patch }) => {
    const { status, ...fields } = patch;
    if (Object.keys(fields).length) await updateTodoItem(item.id, fields);
    if (status && status !== item.status) await setTodoStatus(item, status);
  }));
  const failed = results.find((result) => result.status === 'rejected');
  if (failed) throw failed.reason;
}
