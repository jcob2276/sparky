import { readFile } from 'node:fs/promises';
import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

const migration = new URL('../migrations/20261210200000_weekly_balance_data.sql', import.meta.url);
const USER = '00000000-0000-0000-0000-000000000001';

async function setup() {
  const db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $f$ select nullif(current_setting('test.uid', true), '')::uuid $f$;
    grant usage on schema auth to authenticated;
    create table public.todo_items(id uuid primary key default gen_random_uuid(), user_id uuid not null, title text, due_date date);
    create table public.vanguard_calendar(id uuid primary key default gen_random_uuid(), user_id uuid not null, event_id text,
      summary text, start_time timestamptz, end_time timestamptz, is_all_day boolean default false, category text);
    grant select, update on public.todo_items to authenticated;
    grant select on public.vanguard_calendar to authenticated;
    insert into auth.users values ('${USER}');
    insert into public.vanguard_calendar(user_id, summary, category) values
      ('${USER}', 'Trening kalisteniczny', 'google_sync'),
      ('${USER}', 'Trening zespołu', 'praca'),
      ('${USER}', 'Coś nowego', 'google_sync');
  `);
  await db.exec(await readFile(migration, 'utf8'));
  return db;
}

test('every move of a set due date is logged, the first date is not', async () => {
  const db = await setup();
  try {
    await db.exec(`insert into public.todo_items(user_id, title) values ('${USER}', 'a');`);
    await db.exec(`update public.todo_items set due_date = '2026-12-10'`);
    await db.exec(`set test.uid = '${USER}'; set role authenticated;`);
    await db.exec(`update public.todo_items set due_date = '2026-12-11'`);
    await db.exec(`update public.todo_items set due_date = '2026-12-11'`);
    await db.exec(`update public.todo_items set due_date = null`);
    const { rows } = await db.query('select old_due_date::text o, new_due_date::text n from public.todo_reschedules order by id');
    assert.deepEqual(rows, [{ o: '2026-12-10', n: '2026-12-11' }, { o: '2026-12-11', n: null }]);
    await assert.rejects(() => db.exec(`delete from public.todo_reschedules`), { code: '42501' });
  } finally {
    await db.close();
  }
});

test('sphere comes from a manual category, then a title rule, else stays empty', async () => {
  const db = await setup();
  try {
    await db.exec(`set test.uid = '${USER}'; set role authenticated;`);
    const read = async () => (await db.query('select summary, sphere from public.vanguard_calendar_spheres order by summary')).rows;
    assert.deepEqual(await read(), [
      { summary: 'Coś nowego', sphere: null },
      { summary: 'Trening kalisteniczny', sphere: 'cialo_trening' },
      { summary: 'Trening zespołu', sphere: 'praca' },
    ]);
    await db.exec(`insert into public.calendar_sphere_rules(user_id, pattern, sphere) values ('${USER}', 'coś nowego', 'finanse')`);
    assert.equal((await read())[0].sphere, 'finanse');
  } finally {
    await db.close();
  }
});
