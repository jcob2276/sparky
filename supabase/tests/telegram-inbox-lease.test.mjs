import { readFile } from 'node:fs/promises';
import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

const migration = new URL('../migrations/20261208110000_telegram_inbox_lease.sql', import.meta.url);

async function withDb(run) {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role; create role sparky_worker;
      create table public.vanguard_telegram_inbox(
        id uuid primary key default gen_random_uuid(), payload jsonb not null,
        status varchar(20) not null default 'pending', error_log text,
        created_at timestamptz default now(), updated_at timestamptz default now(), worker_type text default 'edge');
      create table public.audit_events(user_id uuid, event_type text, severity text, message text, metadata jsonb);
      create table public.outbound_messages(user_id uuid, chat_id bigint, payload jsonb, status text, priority int);
      create table public._trigger_secrets(name text, secret text);
      insert into public._trigger_secrets values ('service_role_key', 'k');
      create table public.dispatched(kind text, body jsonb);
      create schema pgmq; create schema net;
      create function pgmq.send(q text, m jsonb) returns bigint language sql as
        $$ insert into public.dispatched values ('vps', m); select 1::bigint $$;
      create function net.http_post(url text, headers jsonb, body jsonb) returns bigint language sql as
        $$ insert into public.dispatched values ('edge', body); select 1::bigint $$;
    `);
    await db.exec(await readFile(migration, 'utf8'));
    const one = async (sql, params) => (await db.query(sql, params)).rows[0];
    let updateId = 0;
    await run({
      db, one,
      add: async (message = { text: 'x', chat: { id: 1 } }, workerType = 'edge') => (await one(
        'insert into public.vanguard_telegram_inbox(payload, worker_type) values ($1, $2) returning id',
        [JSON.stringify({ update_id: ++updateId, message }), workerType])).id,
      claim: (id, token = null) => one('select * from public.claim_telegram_inbox($1, $2)', [id, token]),
      complete: async (id, token) => (await one('select public.complete_telegram_inbox($1, $2) ok', [id, token])).ok,
      fail: async (id, token) => (await one(`select public.fail_telegram_inbox($1, $2, 'err') ok`, [id, token])).ok,
      row: id => one('select * from public.vanguard_telegram_inbox where id = $1', [id]),
      set: (id, sql) => db.query(`update public.vanguard_telegram_inbox set ${sql} where id = $1`, [id]),
      watchdog: async () => (await one('select public.vanguard_inbox_watchdog() n')).n,
      dispatched: async () => (await db.query('select * from public.dispatched')).rows,
    });
  } finally {
    await db.close();
  }
}

const EXPIRED = "leased_until = now() - interval '1 second'";

test('a Telegram update enters the inbox once', () => withDb(async ({ db }) => {
  const insert = `insert into public.vanguard_telegram_inbox(payload) values ('{"update_id": 7}')`;
  await db.exec(insert);
  await assert.rejects(() => db.exec(insert), { code: '23505' });
}));

test('a live lease blocks a second claim; an expired one is reclaimed up to three times', () => withDb(async t => {
  const id = await t.add();
  const first = await t.claim(id);
  assert.equal(first.attempts, 1);
  assert.equal(await t.claim(id), undefined);
  for (const attempts of [2, 3]) {
    await t.set(id, EXPIRED);
    const next = await t.claim(id);
    assert.equal(next.attempts, attempts);
    assert.notEqual(next.lease_token, first.lease_token);
  }
  await t.set(id, EXPIRED);
  assert.equal(await t.claim(id), undefined);
}));

test('hand-off rotates the token without spending an attempt', () => withDb(async t => {
  const id = await t.add();
  const vps = await t.claim(id);
  const edge = await t.claim(id, vps.lease_token);
  assert.equal(edge.attempts, 1);
  assert.equal(await t.claim(id, vps.lease_token), undefined);
  assert.equal(await t.fail(id, vps.lease_token), false);
  assert.equal(await t.complete(id, edge.lease_token), true);
  assert.equal((await t.row(id)).status, 'completed');
  assert.equal(await t.claim(id), undefined);
}));

test('failure returns the record to the queue, then ends as failed', () => withDb(async t => {
  const id = await t.add();
  for (const status of ['pending', 'pending', 'failed']) {
    const lease = await t.claim(id);
    assert.equal(await t.fail(id, lease.lease_token), true);
    assert.equal((await t.row(id)).status, status);
  }
  assert.equal(await t.claim(id), undefined);
}));

test('watchdog retries on the right worker before it gives up', () => withDb(async t => {
  const text = await t.add();
  const voice = await t.add({ voice: { duration: 5 }, chat: { id: 1 } }, 'vps');
  const live = await t.add();
  for (const id of [text, voice, live]) await t.claim(id);
  for (const id of [text, voice]) await t.set(id, EXPIRED);
  assert.equal(await t.watchdog(), 0);
  assert.deepEqual((await t.dispatched()).map(d => [d.kind, d.body.record?.id ?? d.body.payload.inbox_id]).sort(),
    [['edge', text], ['vps', voice]]);
  assert.equal((await t.row(text)).status, 'pending');
  assert.equal((await t.row(live)).status, 'processing');

  await t.watchdog(); // w oknie odstepu nic nie dubluje
  assert.equal((await t.dispatched()).length, 2);

  await t.set(text, `status = 'processing', attempts = 3, ${EXPIRED}`);
  assert.equal(await t.watchdog(), 1);
  assert.equal((await t.row(text)).status, 'timeout');
  assert.equal((await t.dispatched()).length, 2);
  assert.equal((await t.one('select count(*)::int n from public.outbound_messages')).n, 1);
}));

test('watchdog leaves a voice waiting in pgmq alone but re-sends a lost Edge call', () => withDb(async t => {
  const voice = await t.add({ voice: { duration: 5 }, chat: { id: 1 } }, 'vps');
  const text = await t.add();
  for (const id of [voice, text]) await t.set(id, "updated_at = now() - interval '6 minutes'");
  await t.watchdog();
  assert.deepEqual((await t.dispatched()).map(d => d.body.record.id), [text]);
  assert.equal((await t.row(voice)).status, 'pending');
}));

test('old records are never replayed on deploy; records without a lease keep the previous rule', () => withDb(async t => {
  const oldPending = await t.add();
  await t.set(oldPending, "created_at = now() - interval '2 days', updated_at = now() - interval '2 days'");
  const oldProcessing = await t.add();
  await t.set(oldProcessing, "status = 'processing', created_at = now() - interval '2 days', updated_at = now() - interval '2 days'");
  const legacy = await t.add();
  await t.set(legacy, "status = 'processing', updated_at = now() - interval '2 minutes'");
  assert.equal(await t.watchdog(), 1);
  assert.equal((await t.row(oldPending)).status, 'pending');
  assert.equal((await t.row(oldProcessing)).status, 'timeout');
  assert.equal((await t.row(legacy)).status, 'timeout');
  assert.deepEqual(await t.dispatched(), []);
}));

test('a voice that failed three times alerts with a button, once; a text nobody claimed alerts too', () => withDb(async t => {
  const voice = await t.add({ voice: { duration: 5 }, chat: { id: 1 } }, 'vps');
  await t.set(voice, "status = 'failed', attempts = 3");
  const text = await t.add();
  await t.set(text, "created_at = now() - interval '40 minutes', updated_at = now() - interval '5 minutes'");
  assert.equal(await t.watchdog(), 2);
  assert.equal(await t.watchdog(), 0);
  const [{ payload }] = (await t.db.query('select payload from public.outbound_messages')).rows;
  assert.equal(payload.body.reply_markup.inline_keyboard[0][0].callback_data, `retry_inbox:${voice}`);
  assert.equal((await t.row(text)).status, 'timeout');
}));

test('only server roles may call the RPCs', () => withDb(async ({ one }) => {
  const can = async (role, fn) => (await one('select has_function_privilege($1, $2, $3) ok', [role, fn, 'execute'])).ok;
  const fns = { claim: 'public.claim_telegram_inbox(uuid,uuid)', complete: 'public.complete_telegram_inbox(uuid,uuid)', fail: 'public.fail_telegram_inbox(uuid,uuid,text)' };
  for (const fn of Object.values(fns)) {
    assert.equal(await can('anon', fn), false);
    assert.equal(await can('authenticated', fn), false);
    assert.equal(await can('service_role', fn), true);
  }
  assert.equal(await can('sparky_worker', fns.claim), true);
  assert.equal(await can('sparky_worker', fns.complete), false);
}));
