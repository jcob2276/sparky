import { readFile } from 'node:fs/promises';
import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

const migration = new URL('../migrations/20261210210000_todo_recurrence_next_instance.sql', import.meta.url);

async function setup() {
  const db = new PGlite();
  await db.exec(`
    set timezone = 'UTC';
    create role anon; create role authenticated;
    create table public.todo_items(
      id uuid primary key default gen_random_uuid(), user_id uuid not null default '00000000-0000-0000-0000-000000000001',
      section_id uuid, project_id uuid, title text not null, notes text, priority text default 'normal', tags text[] default '{}',
      due_date date, recurrence text, duration_minutes int, scheduled_time timestamptz, reminder_at timestamptz,
      is_important boolean default false, parent_task_id uuid, category text, sort_order int default 0, recurrence_origin_id uuid,
      status text not null default 'open', created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
      constraint todo_items_user_id_section_id_title_key unique (user_id, section_id, title),
      constraint recurrence_requires_due_date check (recurrence is null or due_date is not null));
    create unique index todo_items_recurrence_instance_unique on public.todo_items(recurrence_origin_id, due_date) where recurrence_origin_id is not null;
    create function public.touch() returns trigger language plpgsql as $f$ begin new.updated_at = clock_timestamp(); return new; end $f$;
    create trigger touch before update on public.todo_items for each row execute function public.touch();
    create function public.create_next_recurring_todo() returns trigger language plpgsql as $f$ begin return new; end $f$;
    create trigger todo_items_create_next_recurrence after update of status on public.todo_items for each row execute function public.create_next_recurring_todo();
  `);
  await db.exec(await readFile(migration, 'utf8'));
  return db;
}
const SECTION = '00000000-0000-0000-0000-0000000000aa';
const add = (db, title, due, recurrence, extra = {}) =>
  db.query('insert into public.todo_items(title, due_date, recurrence, section_id, scheduled_time) values ($1,$2,$3,$4,$5)',
    [title, due, recurrence, 'section' in extra ? extra.section : SECTION, extra.time ?? null]);
const setStatus = (db, title, from, to) => db.query('update public.todo_items set status=$3 where title=$1 and status=$2', [title, from, to]);
const open = async (db, title) => (await db.query(
  "select due_date::text due, scheduled_time from public.todo_items where title=$1 and status='open' order by due_date", [title])).rows;

test('every recurrence creates the next instance, also inside a section', async () => {
  const db = await setup();
  try {
    const cases = [['d', 'daily', '2030-01-04', '2030-01-05'], ['wd-fri', 'weekdays', '2030-01-04', '2030-01-07'],
      ['wd-sat', 'weekdays', '2030-01-05', '2030-01-07'], ['wd-mon', 'weekdays', '2030-01-07', '2030-01-08'],
      ['w', 'weekly', '2030-01-04', '2030-01-11'], ['b', 'biweekly', '2030-01-04', '2030-01-18'], ['m', 'monthly', '2030-01-31', '2030-02-28']];
    for (const [title, recurrence, due, next] of cases) {
      await add(db, title, due, recurrence);
      await setStatus(db, title, 'open', 'done');
      assert.deepEqual((await open(db, title)).map((r) => r.due), [next], title);
    }
  } finally { await db.close(); }
});

test('the wall-clock hour survives the DST change', async () => {
  const db = await setup();
  try {
    await add(db, 't', '2030-03-30', 'daily', { time: '2030-03-30T15:00:00+01:00' });
    await setStatus(db, 't', 'open', 'done');
    assert.equal((await open(db, 't'))[0].scheduled_time.toISOString(), '2030-03-31T13:00:00.000Z');
  } finally { await db.close(); }
});

test('undo removes the untouched next instance and keeps an edited one', async () => {
  const db = await setup();
  try {
    await add(db, 'u', '2030-01-04', 'weekly');
    await setStatus(db, 'u', 'open', 'done');
    await setStatus(db, 'u', 'done', 'open');
    assert.deepEqual((await open(db, 'u')).map((r) => r.due), ['2030-01-04']);

    await add(db, 'e', '2030-01-04', 'weekly', { section: null });
    await setStatus(db, 'e', 'open', 'done');
    await db.exec('select pg_sleep(0.02)'); // człowiek edytuje później niż w tej samej milisekundzie
    await db.exec("update public.todo_items set notes='x' where title='e' and status='open'");
    await setStatus(db, 'e', 'done', 'open');
    assert.equal((await open(db, 'e')).length, 2);

    // w sekcji dwa otwarte o tym samym tytule nie mogą istnieć: cofnięcie jest odrzucane, edycja zostaje
    await add(db, 's', '2030-01-04', 'weekly');
    await setStatus(db, 's', 'open', 'done');
    await db.exec('select pg_sleep(0.02)'); // człowiek edytuje później niż w tej samej milisekundzie
    await db.exec("update public.todo_items set notes='x' where title='s' and status='open'");
    await assert.rejects(() => setStatus(db, 's', 'done', 'open'), { code: '23505' });
    assert.deepEqual((await open(db, 's')).map((r) => r.due), ['2030-01-11']);
  } finally { await db.close(); }
});

test('a title is unique only among open tasks', async () => {
  const db = await setup();
  try {
    await add(db, 'again', null, null);
    await assert.rejects(() => add(db, 'again', null, null), { code: '23505' });
    await setStatus(db, 'again', 'open', 'done');
    await add(db, 'again', null, null);
    await assert.rejects(() => setStatus(db, 'again', 'done', 'open'), { code: '23505' });
  } finally { await db.close(); }
});

test('a long overdue task jumps to the next date after today, and undo removes it', async () => {
  const db = await setup();
  try {
    const today = (await db.query("select (now() at time zone 'Europe/Warsaw')::date::text t")).rows[0].t;
    for (const recurrence of ['daily', 'weekdays', 'weekly', 'biweekly', 'monthly']) {
      await add(db, recurrence, '2025-01-31', recurrence);
      await setStatus(db, recurrence, 'open', 'done');
      const [next] = await open(db, recurrence);
      assert.ok(next.due > today, `${recurrence}: ${next.due}`);
      if (recurrence === 'monthly') {
        const end = (await db.query("select (date_trunc('month', $1::date) + interval '1 month - 1 day')::date::text e", [next.due])).rows[0].e;
        assert.equal(next.due, end, 'the last day of the month is kept');
      }
      await setStatus(db, recurrence, 'done', 'open');
      assert.deepEqual((await open(db, recurrence)).map((r) => r.due), ['2025-01-31']);
    }
  } finally { await db.close(); }
});
