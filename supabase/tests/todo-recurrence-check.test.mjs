import { readFile } from 'node:fs/promises';
import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

const migration = new URL('../migrations/20261208200000_todo_recurrence_single_check.sql', import.meta.url);

test('every recurrence the task editor offers can be saved', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create table public.todo_items(
        id serial primary key, recurrence text, due_date date,
        constraint todo_items_recurrence_check check (recurrence = any (array['daily','weekly','monthly'])),
        constraint todo_items_recurrence_format check (recurrence is null or recurrence = any (array['daily','weekdays','weekly','biweekly','monthly'])));
    `);
    await assert.rejects(() => db.exec(`insert into public.todo_items(recurrence, due_date) values ('weekdays', current_date)`), { code: '23514' });

    await db.exec(await readFile(migration, 'utf8'));

    for (const recurrence of ['daily', 'weekdays', 'weekly', 'biweekly', 'monthly']) {
      await db.query('insert into public.todo_items(recurrence, due_date) values ($1, current_date)', [recurrence]);
    }
    await assert.rejects(() => db.exec(`insert into public.todo_items(recurrence) values ('yearly')`), { code: '23514' });
  } finally {
    await db.close();
  }
});
