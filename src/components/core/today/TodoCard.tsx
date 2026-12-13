import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { createTodoItem, listTodoItems } from '../../../lib/todo/todo';
import { formatShortDateWarsaw, getTodayWarsaw } from '../../../lib/date';
import { todoKeys } from '../../../lib/queryKeys';
import { notify } from '../../../lib/notify';
import { ControlInput, Pressable } from '../../ui/ControlPrimitives';

const SHOWN = 4;

/** Kilka spraw z To-do (najpierw z najstarszym terminem), szybkie dopisanie i wejście w całą listę. */
export default function TodoCard({ userId, skipIds }: { userId: string; skipIds: string[] }) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const today = getTodayWarsaw();
  const { data: todos = [] } = useQuery({ queryKey: todoKeys.items(userId), queryFn: () => listTodoItems(userId), staleTime: 30_000 });
  const [title, setTitle] = useState('');
  const [saving, setSaving] = useState(false);

  const open = todos.filter((todo) => todo.status === 'open');
  const shown = open
    .filter((todo) => !skipIds.includes(todo.id))
    .sort((a, b) => (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999'))
    .slice(0, SHOWN);

  const add = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim() || saving) return;
    setSaving(true);
    try {
      await createTodoItem(userId, { title: title.trim() });
      setTitle('');
      await client.invalidateQueries({ queryKey: todoKeys.all });
    } catch {
      notify('Nie udało się dodać do To-do.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="day-card">
      <div className="day-head"><h2 className="day-h2">Z listy To-do</h2><span className="day-meta">{open.length} otwartych</span></div>
      {shown.map((todo) => (
        <Pressable key={todo.id} className="day-row w-full text-left" onClick={() => navigate(`/todo?task=${todo.id}`)}>
          <span className="min-w-0 flex-1">
            <span className="day-body block">{todo.title}</span>
            {todo.due_date && (
              <span className={`day-meta block ${todo.due_date < today ? 'day-orange' : ''}`}>
                {todo.due_date < today ? 'zaległe od' : 'termin'} {formatShortDateWarsaw(todo.due_date)}
              </span>
            )}
          </span>
        </Pressable>
      ))}
      <form className="mt-2 flex gap-2" onSubmit={(event) => { void add(event); }}>
        <ControlInput className="day-field flex-1" aria-label="Nowa sprawa do To-do" placeholder="Dodaj do To-do" value={title} onChange={(event) => setTitle(event.target.value)} />
        <Pressable type="submit" className="day-round" aria-label="Dodaj do To-do" disabled={saving || !title.trim()}><Plus size={20} aria-hidden="true" /></Pressable>
      </form>
      <Pressable className="day-pill mt-2 w-full" onClick={() => navigate('/todo')}>Cała lista</Pressable>
    </section>
  );
}
