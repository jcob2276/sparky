import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import type { TodoItemRow } from '../../../lib/todo/todo';
import WeeklyReviewTaskRow from './WeeklyReviewTaskRow';

const task = {
  id: 'task', user_id: 'owner', title: 'Egzamin z matematycznych podstaw informatyki',
  notes: 'Zakres: rozdziały 1–8', status: 'open', priority: 'normal', tags: [], category: null,
  created_at: '', updated_at: '', completed_at: null, due_date: null, deadline_date: null,
  scheduled_time: null, project_id: null, section_id: null, sort_order: 0, location_name: null,
  ai_bucket: null, ai_classified_at: null, duration_minutes: null, is_important: false, is_milestone: false,
  parent_task_id: null, recurrence: null, recurrence_origin_id: null, reminder_at: null, reminder_sent: false,
} satisfies TodoItemRow;

it('shows full task information and allows independent deadline and category changes', () => {
  const change = vi.fn();
  render(<ul><WeeklyReviewTaskRow task={task} sections={[]} changed={false} onChange={change} onReset={vi.fn()} /></ul>);
  expect(screen.getByText(task.title)).toBeVisible();
  expect(screen.getByText(task.notes)).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: /Egzamin/ }));
  const category = screen.getByLabelText('Kategoria');
  expect(category).not.toHaveAttribute('multiple');
  fireEvent.change(category, { target: { value: 'praca' } });
  fireEvent.change(screen.getByLabelText('Termin końcowy'), { target: { value: '2026-12-15' } });
  expect(change).toHaveBeenNthCalledWith(1, { category: 'praca' });
  expect(change).toHaveBeenNthCalledWith(2, { deadline_date: '2026-12-15' });
});

it('keeps completed tasks visible and allows staged changes to be undone', () => {
  const reset = vi.fn();
  render(<ul><WeeklyReviewTaskRow task={{ ...task, status: 'done' }} sections={[]} changed onChange={vi.fn()} onReset={reset} /></ul>);
  expect(screen.getByText(task.title)).toBeVisible();
  expect(screen.getByText('Oznaczone jako zrobione')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Cofnij zmiany' }));
  expect(reset).toHaveBeenCalledOnce();
});
