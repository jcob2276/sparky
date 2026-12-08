import { supabase } from '../supabase';
import { weekReviewKeys } from '../goal/goalSpine.derive';
import { setTodoStatus, updateTodoItem, type TodoItemRow, type TodoItemUpdate } from './todo';
import { normalizeTodoSchedule } from './todoIntegrity';

export async function fetchTaskReviewRecap(userId: string, weekStart: string) {
  // Recap zapisuje cykl przeglądu pod niedzielą, starsze tygodnie mają poniedziałek.
  const keys = weekReviewKeys(weekStart);
  const { data, error } = await supabase.from('weekly_reviews').select('week_start, ai_recap')
    .eq('user_id', userId).in('week_start', keys);
  if (error) throw error;
  const rows = data ?? [];
  return keys.map((key) => rows.find((row) => row.week_start === key)?.ai_recap).find((recap) => recap != null) ?? null;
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
