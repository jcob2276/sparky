import { readFile } from 'node:fs/promises';
import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

const owner = '00000000-0000-4000-8000-000000000001';
const other = '00000000-0000-4000-8000-000000000002';
const pending = '00000000-0000-4000-8000-000000000003';
const denied = '00000000-0000-4000-8000-000000000004';
const decision = 'select resolve_sparky_mcp_task($1, $2, $3) as result';

test('MCP approval writes exactly one owner task and denial writes none', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create role service_role bypassrls;
      create schema auth;
      create table auth.users(id uuid primary key);
      create table public.todo_items(
        id uuid primary key default gen_random_uuid(), user_id uuid,
        title text, notes text, due_date date, status text
      );
      grant insert, select on public.todo_items to service_role;
    `);
    const url = new URL('../../supabase/migrations/20261207224723_sparky_mcp_access_tokens.sql', import.meta.url);
    await db.exec(await readFile(url, 'utf8'));
    await db.query('insert into auth.users values ($1), ($2)', [owner, other]);
    await db.exec('set role service_role');
    await db.query(`insert into public.sparky_mcp_task_requests(id, request_id, user_id, title)
      values ($1,$1,$3,'First'), ($2,$2,$3,'Second')`, [pending, denied, owner]);
    assert.deepEqual((await db.query('select * from public.todo_items')).rows, []);
    assert.equal((await db.query(decision, [other, pending, 'approved'])).rows[0].result, null);
    const approved = (await db.query(decision, [owner, pending, 'approved'])).rows[0].result;
    assert.equal(approved.status, 'approved');
    assert.equal((await db.query(decision, [owner, pending, 'approved'])).rows[0].result.task_id, approved.task_id);
    assert.equal((await db.query(decision, [owner, denied, 'denied'])).rows[0].result.status, 'denied');
    assert.equal((await db.query(decision, [owner, denied, 'approved'])).rows[0].result.status, 'denied');
    assert.deepEqual((await db.query('select id,user_id,title,status from public.todo_items')).rows, [
      { id: approved.task_id, user_id: owner, title: 'First', status: 'open' },
    ]);
    await db.exec('set role authenticated');
    await assert.rejects(() => db.query(decision, [owner, pending, 'approved']), { code: '42501' });
    await assert.rejects(() => db.query('select * from public.sparky_mcp_access_tokens'), { code: '42501' });
  } finally {
    await db.close();
  }
});
