import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Check, Shield, Star, Wallet, Zap } from 'lucide-react';
import { listTodoItems, setTodoStatus, updateTodoItem, type TodoItemRow } from '../../../lib/todo/todo';
import { formatShortDateWarsaw, getTodayWarsaw } from '../../../lib/date';
import { overdueNeedingDecision } from '../../../lib/todayPicks';
import { todoKeys } from '../../../lib/queryKeys';
import { notify } from '../../../lib/notify';
import { Pressable } from '../../ui/ControlPrimitives';
import PowerList from '../../lifestyle/PowerList';
import { usePowerListData } from '../../lifestyle/usePowerListData';
import type { DailyWinWithTasks } from '../../lifestyle/usePowerListTypes';

export interface DayPlanProps {
  todayWin: DailyWinWithTasks | null;
  onUpdate?: (data: Record<string, unknown>) => void;
  planDaySignal?: number;
  onOpenShutdown?: () => void;
}

const SPHERE: Record<string, { label: string; icon: typeof Star; tone: string }> = {
  cialo: { label: 'Ciało', icon: Shield, tone: 'day-green' },
  duch: { label: 'Duch', icon: Zap, tone: 'day-blue' },
  konto: { label: 'Konto', icon: Wallet, tone: 'day-orange' },
};
const OWN = { label: 'Dowolne', icon: Star, tone: 'day-muted' };
const sphereOf = (category: string | null | undefined) => SPHERE[category ?? ''] ?? OWN;
const BLOCK_MS = 25 * 60_000;

/** 25 minut na zadanie. Licznik żyje tylko na otwartym ekranie. */
function TimerButton({ title }: { title: string }) {
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (endsAt === null) return;
    const id = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= endsAt) {
        setEndsAt(null);
        notify('25 minut minęło.', 'success');
      }
    }, 1000);
    return () => clearInterval(id);
  }, [endsAt]);

  const left = endsAt === null ? BLOCK_MS : Math.max(0, endsAt - now);
  return (
    <Pressable
      className="day-pill ui-num"
      aria-label={endsAt === null ? `25 minut na: ${title}` : 'Zatrzymaj licznik'}
      onClick={() => {
        if (endsAt !== null) { setEndsAt(null); return; }
        const current = Date.now();
        setNow(current);
        setEndsAt(current + BLOCK_MS);
      }}
    >
      {endsAt === null ? '25 min' : `${Math.floor(left / 60_000)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}`}
    </Pressable>
  );
}

function Rows({ userId, plan, evening }: { userId: string; plan: DayPlanProps; evening: boolean }) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const today = getTodayWarsaw();
  const data = usePowerListData({ todayWin: plan.todayWin, onUpdate: plan.onUpdate, planDaySignal: plan.planDaySignal });
  const { data: todos = [] } = useQuery({ queryKey: todoKeys.items(userId), queryFn: () => listTodoItems(userId), staleTime: 30_000 });
  const [dropped, setDropped] = useState<TodoItemRow | null>(null);

  const rows = [...((data.todayWin ?? plan.todayWin)?.daily_win_tasks ?? [])]
    .sort((a, b) => a.slot - b.slot)
    .filter((row) => row.title.trim());
  const late = new Map(overdueNeedingDecision(todos, today).map((todo) => [todo.id, todo]));
  const loose = [...late.values()].filter((todo) => !rows.some((row) => row.todo_id === todo.id));
  const firstOpen = rows.find((row) => !row.done);

  const run = async (change: () => Promise<unknown>) => {
    try {
      await change();
      await client.invalidateQueries({ queryKey: todoKeys.all });
    } catch {
      notify('Nie udało się zapisać zadania.', 'error');
    }
  };

  const decide = (todo: TodoItemRow) => (
    <div className="day-actions">
      <Pressable className="day-pill" onClick={() => { void run(() => updateTodoItem(todo.id, { due_date: today })); }}>Dziś</Pressable>
      <Pressable className="day-pill" onClick={() => navigate(`/todo?task=${todo.id}`)}>Inny dzień</Pressable>
      <Pressable className="day-pill day-pill--danger" onClick={() => { void run(async () => { await setTodoStatus(todo, 'dropped'); setDropped(todo); }); }}>Skreśl</Pressable>
    </div>
  );

  return (
    <section className="day-card day-card--list">
      <div className="day-head">
        <h2 className="day-h2">{evening ? 'Co się udało?' : 'Pięć na dziś'}</h2>
        <span className="day-meta">{rows.filter((row) => row.done).length} z {rows.length}</span>
      </div>
      {rows.map((row) => {
        const todo = row.todo_id ? late.get(row.todo_id) : undefined;
        const sphere = sphereOf(row.category);
        const Icon = sphere.icon;
        return (
          <div key={row.id}>
            <div className="day-row">
              <Pressable className={`day-check ${sphere.tone}`} aria-label={`Odhacz: ${row.title}`} aria-pressed={Boolean(row.done)}
                onClick={() => { void data.toggleTask(row.slot - 1); }}>
                <span>{row.done && <Check size={16} strokeWidth={3} aria-hidden="true" />}</span>
              </Pressable>
              <div className="min-w-0 flex-1">
                <p className="day-body">{row.title}</p>
                <p className={`day-sphere-label ${sphere.tone}`}>
                  <Icon size={13} aria-hidden="true" />{sphere.label}
                  {todo && <span className="day-orange">· zaległe od {formatShortDateWarsaw(todo.due_date!)}</span>}
                </p>
              </div>
              {!evening && row.id === firstOpen?.id && <TimerButton key={row.id} title={row.title} />}
            </div>
            {!evening && todo && !row.done && decide(todo)}
          </div>
        );
      })}
      {!evening && loose.map((todo) => (
        <div key={todo.id}>
          <div className="day-row">
            <div className="min-w-0 flex-1">
              <p className="day-body">{todo.title}</p>
              <p className="day-meta day-orange">Poza piątką · zaległe od {formatShortDateWarsaw(todo.due_date!)}</p>
            </div>
          </div>
          {decide(todo)}
        </div>
      ))}
      {dropped && (
        <div role="status" className="day-undo">
          <span className="truncate">Skreślone: {dropped.title}</span>
          <Pressable className="min-h-11 px-3 font-semibold"
            onClick={() => { void run(async () => { await setTodoStatus({ ...dropped, status: 'dropped' }, 'open'); setDropped(null); }); }}>Cofnij</Pressable>
        </div>
      )}
    </section>
  );
}

const EMPTY_SLOTS = ['cialo', 'duch', 'konto', null, null];

/** Dzień bez planu: ta sama karta z pięcioma pustymi miejscami; dotknięcie otwiera układanie. */
function EmptyRows({ onCompose }: { onCompose: () => void }) {
  return (
    <section className="day-card day-card--list">
      <div className="day-head"><h2 className="day-h2">Pięć na dziś</h2><span className="day-meta">0 z 5</span></div>
      {EMPTY_SLOTS.map((category, index) => {
        const sphere = sphereOf(category);
        const Icon = sphere.icon;
        return (
          <Pressable key={index} className="day-row !gap-3 w-full text-left" aria-label={`Ułóż plan dnia: zadanie ${index + 1}, ${sphere.label}`} onClick={onCompose}>
            <span className={`day-sphere ${sphere.tone}`}><Icon size={18} aria-hidden="true" /></span>
            <span className="min-w-0 flex-1">
              <span className="day-body day-muted block">{category ? `Priorytet ${sphere.label}: co dziś?` : `Zadanie ${index + 1}`}</span>
              <span className={`day-sphere-label ${sphere.tone}`}>{sphere.label}</span>
            </span>
          </Pressable>
        );
      })}
    </section>
  );
}

/** Pięć zadań dnia. Bez planu najpierw puste miejsca, potem zwykłe układanie dnia (PowerList). */
export default function DayTasks({ userId, plan, evening }: { userId: string; plan: DayPlanProps; evening: boolean }) {
  const today = getTodayWarsaw();
  const [composing, setComposing] = useState(false);
  const hasPlan = plan.todayWin?.user_id === userId && plan.todayWin.date === today
    && Boolean(plan.todayWin.daily_win_tasks?.some((row) => row.title.trim()));
  if (hasPlan) return <Rows key={`${userId}:${today}`} userId={userId} plan={plan} evening={evening} />;
  if (composing || plan.planDaySignal) return <PowerList {...plan} />;
  return <EmptyRows onCompose={() => setComposing(true)} />;
}
