import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { listTodoItems, updateTodoItem } from '../../../lib/todo/todo';
import { buildTodayBrief } from '../../../lib/todayBrief';
import { getTodayWarsaw, shiftDateStr } from '../../../lib/date';
import { useDailyStrainOura } from '../../../lib/biometricsApi';
import { todoKeys } from '../../../lib/queryKeys';
import { notify } from '../../../lib/notify';
import { useTodayCalendarEvents } from '../../calendar/hooks/useTodayCalendarEvents';
import type { DailyWinWithTasks } from '../../lifestyle/usePowerListTypes';
import Button from '../../ui/Button';
import HawkinsCompass from './HawkinsCompass';

export default function TodayBrief({ userId, todayWin }: { userId: string; todayWin: DailyWinWithTasks | null }) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const today = getTodayWarsaw();
  const tomorrow = shiftDateStr(today, 1);
  const todays = useTodayCalendarEvents(userId, today);
  const tomorrows = useTodayCalendarEvents(userId, tomorrow);
  const tasks = useQuery({
    queryKey: todoKeys.items(userId),
    queryFn: () => listTodoItems(userId),
    staleTime: 30_000,
  });
  const oura = useDailyStrainOura(userId).data?.day;

  const brief = tasks.data ? buildTodayBrief({
    nowMs: todays.nowMs,
    today,
    events: todays.events,
    tomorrowEvents: tomorrows.events,
    tasks: tasks.data,
    wins: todayWin?.daily_win_tasks ?? [],
    sleep: oura?.summary?.date === today ? oura.summary : null,
  }) : null;

  const postpone = async (id: string) => {
    try {
      await updateTodoItem(id, { due_date: tomorrow });
      await client.invalidateQueries({ queryKey: todoKeys.all });
    } catch {
      notify('Nie udało się przełożyć zadania.', 'error');
    }
  };

  return (
    <div className="space-y-2 px-1 pt-1 pb-1">
      <h2 className="font-display text-xl font-black leading-snug tracking-tight text-text-primary md:text-3xl">
        {brief?.text || 'Cześć, Jakub'}
      </h2>
      {brief?.task && (
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="min-h-11" onClick={() => navigate(`/todo?task=${brief.task!.id}`)}>
            Otwórz
          </Button>
          {brief.canPostpone && (
            <Button variant="ghost" size="sm" className="min-h-11" onClick={() => { void postpone(brief.task!.id); }}>
              Jutro
            </Button>
          )}
        </div>
      )}
      <HawkinsCompass userId={userId} />
    </div>
  );
}
