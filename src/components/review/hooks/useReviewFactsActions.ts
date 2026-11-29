import { useContext, useState } from 'react';
import { QueryClientContext } from '@tanstack/react-query';
import { persistDailyWinTaskDone } from '../../../lib/dailyWinTasksApi';
import { notify } from '../../../lib/notify';
import { financeKeys, reviewCycleKeys } from '../../../lib/queryKeys';
import type { ReviewContext, ReviewExpenseCategory, ReviewTaskItem } from '../../../lib/goal/reviewCycle.data';

/** Odhaczanie zadań i przypisywanie kategorii wydatków w przeglądzie: optymistycznie w cache, potem zapis i odświeżenie. */
export function useReviewFactsActions(userId: string | undefined, dueKey: string | undefined) {
  const queryClient = useContext(QueryClientContext);
  const [togglingTaskId, setTogglingTaskId] = useState<string | null>(null);

  const invalidateReview = () => {
    if (!userId || !dueKey || !queryClient) return;
    void queryClient.invalidateQueries({ queryKey: reviewCycleKeys.context(userId, dueKey) });
  };

  const handleToggleTask = userId && dueKey ? async (task: ReviewTaskItem) => {
    const nextDone = !task.done;
    const completedAt = nextDone ? new Date().toISOString() : null;
    setTogglingTaskId(task.id);

    queryClient?.setQueryData<ReviewContext | undefined>(reviewCycleKeys.context(userId, dueKey), (prev) => {
      if (!prev?.tasks) return prev;
      const all = [...prev.tasks.done, ...prev.tasks.missed].map((t) =>
        t.id === task.id ? { ...t, done: nextDone } : t,
      );
      const done = all.filter((t) => t.done);
      const missed = all.filter((t) => !t.done);
      const days = prev.days?.map((d) => {
        if (d.date !== task.date) return d;
        const dayTasks = all.filter((t) => t.date === d.date);
        return { ...d, tasksDone: dayTasks.filter((t) => t.done).length, tasksTotal: dayTasks.length };
      });
      return { ...prev, tasks: { done, missed }, days };
    });

    try {
      await persistDailyWinTaskDone(userId, task.id, nextDone, completedAt);
      invalidateReview();
    } catch {
      invalidateReview();
      notify('Nie udało się zapisać zmiany zadania', 'error');
    } finally {
      setTogglingTaskId(null);
    }
  } : undefined;

  const handleCategorized = userId && dueKey ? (txId: string, newCategory: string) => {
    queryClient?.setQueryData<ReviewContext | undefined>(reviewCycleKeys.context(userId, dueKey), (prev) => {
      if (!prev?.expenses) return prev;
      const items = (prev.expenses.items ?? prev.expenses.topExpenses).map((tx) =>
        tx.id === txId ? { ...tx, category: newCategory } : tx,
      );
      const catMap = new Map<string, { total: number; count: number }>();
      for (const tx of items) {
        const cat = tx.category?.trim() || 'Inne';
        const cur = catMap.get(cat) ?? { total: 0, count: 0 };
        catMap.set(cat, { total: cur.total + tx.amount, count: cur.count + 1 });
      }
      const categories: ReviewExpenseCategory[] = Array.from(catMap.entries())
        .map(([category, val]) => ({ category, total: Math.round(val.total), count: val.count }))
        .sort((a, b) => b.total - a.total);
      return { ...prev, expenses: { ...prev.expenses, items, categories } };
    });
    invalidateReview();
    void queryClient?.invalidateQueries({ queryKey: financeKeys.all });
  } : undefined;

  return { queryClient, invalidateReview, handleToggleTask, handleCategorized, togglingTaskId };
}
