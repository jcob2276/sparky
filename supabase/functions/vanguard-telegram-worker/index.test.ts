import { deepStrictEqual as assertEquals } from 'node:assert';
import { PhotoInterceptor } from '../vanguard-telegram/_router/interceptors.ts';

let worker: (req: Request) => Promise<Response>;
const serveDescriptor = Object.getOwnPropertyDescriptor(Deno, 'serve')!;
Object.defineProperty(Deno, 'serve', { configurable: true, writable: true, value: (handler: typeof worker) => { worker = handler; } });
try {
  await import('./index.ts');
} finally {
  Object.defineProperty(Deno, 'serve', serveDescriptor);
}

for (const scenario of ['completed', 'pipeline-error', 'voice-error', 'stream-error']) {
  const fails = scenario !== 'completed';
  const voice = scenario === 'voice-error';
  const stream = scenario === 'stream-error';
  Deno.test(`worker records ${fails ? 'failed' : 'completed'} for ${scenario}`, async () => {
    const settings = {
      SUPABASE_URL: 'https://example.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'test-service-key', SB_SECRET_KEY: '',
      VANGUARD_USER_ID: '11111111-1111-4111-8111-111111111111', TELEGRAM_CHAT_ID: '123',
      TELEGRAM_BOT_TOKEN: 'test-token',
    };
    const prior = new Map(Object.keys(settings).map(key => [key, Deno.env.get(key)]));
    const originalFetch = globalThis.fetch;
    const originalPhoto = PhotoInterceptor.prototype.handle;
    const states: string[] = [];
    let oracleCalls = 0;
    for (const [key, value] of Object.entries(settings)) Deno.env.set(key, value);
    PhotoInterceptor.prototype.handle = async () => {
      if (voice || stream) return false;
      if (fails) throw new Error('pipeline unavailable');
      return true;
    };
    globalThis.fetch = async (input, init) => {
      const req = input instanceof Request ? input : new Request(input, init);
      const url = new URL(req.url);
      if (url.hostname === 'api.telegram.org') {
        return Response.json({ ok: !url.pathname.endsWith('/getFile'), description: 'voice file unavailable' });
      }
      assertEquals(url.hostname, 'example.supabase.co');
      if (url.pathname.endsWith('/vanguard-oracle')) oracleCalls++;
      if (req.method === 'GET') return Response.json(null);
      if (url.pathname === '/rest/v1/rpc/claim_telegram_inbox') {
        states.push('processing');
        return Response.json([{ id: 'inbox-1', attempts: 1, lease_token: 'lease-1', payload: { message: {
          message_id: 2, chat: { id: 123 }, ...(voice ? { voice: { file_id: 'voice-1', duration: 10 } } : { text: 'Notatka' }),
        } } }]);
      }
      if (url.pathname === '/rest/v1/rpc/complete_telegram_inbox') {
        states.push('completed');
        return Response.json(true);
      }
      if (url.pathname === '/rest/v1/rpc/fail_telegram_inbox') {
        const args = await req.json();
        states.push('failed');
        assertEquals(args.p_token, 'lease-1');
        assertEquals(args.p_error.includes(voice ? 'without a VPS transcription' : stream ? 'strumieniu' : 'pipeline unavailable'), true);
        return Response.json(true);
      }
      if (stream && url.pathname === '/rest/v1/vanguard_stream') {
        return Response.json({ message: 'stream unavailable' }, { status: 503 });
      }
      return new Response(null, { status: 204 });
    };
    try {
      const response = await worker(new Request('https://example.supabase.co/functions/v1/vanguard-telegram-worker', {
        method: 'POST', headers: { Authorization: 'Bearer test-service-key', 'Content-Type': 'application/json' },
        body: JSON.stringify({ record: { id: 'inbox-1' } }),
      }));
      assertEquals(response.status, 200);
      assertEquals(states, ['processing', fails ? 'failed' : 'completed']);
      if (stream) assertEquals(oracleCalls, 0);
    } finally {
      globalThis.fetch = originalFetch;
      PhotoInterceptor.prototype.handle = originalPhoto;
      for (const [key, value] of prior) {
        if (value === undefined) Deno.env.delete(key); else Deno.env.set(key, value);
      }
    }
  });
}

/** Worker z zastąpionym fetch; `claims` to kolejne odpowiedzi RPC claim (atomowość w bazie testuje supabase/tests). */
async function withWorker(
  claims: unknown[][],
  run: (call: (body: unknown) => Promise<Response>, requests: { path: string; body: unknown }[]) => Promise<void>,
  tables: Record<string, unknown> = {},
) {
  const settings = {
    SUPABASE_URL: 'https://example.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'test-service-key', SB_SECRET_KEY: '',
    VANGUARD_USER_ID: '11111111-1111-4111-8111-111111111111', TELEGRAM_CHAT_ID: '123', TELEGRAM_BOT_TOKEN: 'test-token',
  };
  const prior = new Map(Object.keys(settings).map(key => [key, Deno.env.get(key)]));
  const originalFetch = globalThis.fetch;
  const requests: { path: string; body: unknown }[] = [];
  for (const [key, value] of Object.entries(settings)) Deno.env.set(key, value);
  globalThis.fetch = async (input, init) => {
    const req = input instanceof Request ? input : new Request(input, init);
    const url = new URL(req.url);
    const path = url.pathname.replace('/rest/v1/', '');
    if (url.hostname === 'api.telegram.org') return Response.json({ ok: true });
    if (req.method === 'GET') return Response.json(tables[path] ?? null);
    requests.push({ path: `${req.method} ${path}`, body: await req.json().catch(() => null) });
    if (path === 'rpc/claim_telegram_inbox') return Response.json(claims.shift() ?? []);
    if (path.startsWith('rpc/')) return Response.json(true);
    return new Response(null, { status: 201 });
  };
  try {
    await run(body => worker(new Request('https://example.supabase.co/functions/v1/vanguard-telegram-worker', {
      method: 'POST', headers: { Authorization: 'Bearer test-service-key', 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })), requests);
  } finally {
    globalThis.fetch = originalFetch;
    for (const [key, value] of prior) {
      if (value === undefined) Deno.env.delete(key); else Deno.env.set(key, value);
    }
  }
}

const claimed = (text: string, attempts = 1) => [{
  id: 'inbox-1', attempts, lease_token: `lease-${attempts}`, payload: { message: { message_id: 2, chat: { id: 123 }, text } },
}];

Deno.test('two parallel claims: exactly one worker processes the message', async () => {
  await withWorker([claimed('/poke 14:00 diale')], async (call, requests) => {
    const bodies = await Promise.all([1, 2].map(async () => (await call({ record: { id: 'inbox-1' } })).json()));
    assertEquals(bodies.filter(body => body.skipped).length, 1);
    const paths = requests.map(r => r.path);
    assertEquals(paths.filter(p => p.endsWith('rpc/claim_telegram_inbox')).length, 2);
    assertEquals(paths.filter(p => p.endsWith('rpc/complete_telegram_inbox')).length, 1);
    assertEquals(paths.filter(p => p.endsWith('outbound_messages')).length, 2); // przypomnienie + potwierdzenie
  });
});

Deno.test('VPS hand-off continues its own lease', async () => {
  await withWorker([claimed('/start')], async (call, requests) => {
    await call({ record: { id: 'inbox-1' }, lease_token: 'vps-lease' });
    assertEquals(requests[0].body, { p_id: 'inbox-1', p_token: 'vps-lease' });
  });
});

for (const text of ['/todo kupić mleko jutro', '/poke 14:00 diale', '/keep pomysł']) {
  Deno.test(`retrying "${text}" repeats the same keys, so the database keeps one copy`, async () => {
    await withWorker([claimed(text, 1), claimed(text, 2)], async (call, requests) => {
      const keys: unknown[][] = [];
      for (let attempt = 0; attempt < 2; attempt++) {
        requests.length = 0;
        await call({ record: { id: 'inbox-1' } });
        keys.push(requests.filter(r => /(todo_items|outbound_messages|vanguard_notes)$/.test(r.path)).map(r => {
          const row = r.body as { id?: string; dedupe_key?: string };
          return row.dedupe_key ?? row.id;
        }));
      }
      assertEquals(keys[0].length, 2); // zapis + odpowiedź
      assertEquals(keys[0].every(Boolean), true);
      assertEquals(new Set(keys[0]).size, 2);
      assertEquals(keys[0], keys[1]);
    });
  });
}

// attempts = 1: ręczne „Ponów” zeruje licznik, a stream z wcześniejszych prób już istnieje.
for (const attempts of [1, 2]) for (const answered of [true, false]) {
  Deno.test(`attempt ${attempts} with a saved stream row ${answered ? 'stops when the answer is queued' : 'resumes without a second stream row'}`, async () => {
    await withWorker([claimed('? co dalej', attempts)], async (call, requests) => {
      await call({ record: { id: 'inbox-1' } });
      const paths = requests.map(r => r.path);
      assertEquals(paths.includes('POST vanguard_stream'), false);
      assertEquals(paths.some(p => p.endsWith('/vanguard-oracle')), !answered);
      assertEquals(paths.some(p => p.endsWith('rpc/complete_telegram_inbox')), true);
      const answer = requests.find(r => r.path.endsWith('outbound_messages'));
      assertEquals((answer?.body as { dedupe_key?: string } | undefined)?.dedupe_key, answered ? undefined : 'tg:inbox-1:answer:0');
    }, {
      vanguard_stream: [{ id: 'stream-1', content: 'co dalej', metadata: {} }],
      outbound_messages: answered ? [{ id: 'out-1' }] : [],
    });
  });
}

Deno.test('a transient error while completing is retried instead of re-running the message', async () => {
  await withWorker([claimed('/start')], async (call, requests) => {
    const mocked = globalThis.fetch;
    let failures = 1;
    globalThis.fetch = (input, init) => {
      const url = input instanceof Request ? input.url : String(input);
      if (url.includes('complete_telegram_inbox') && failures-- > 0) {
        return Promise.resolve(Response.json({ message: 'db down' }, { status: 500 }));
      }
      return mocked(input, init);
    };
    await call({ record: { id: 'inbox-1' } });
    assertEquals(requests.filter(r => r.path.endsWith('rpc/complete_telegram_inbox')).length, 1);
    assertEquals(requests.some(r => r.path.endsWith('rpc/fail_telegram_inbox')), false);
  });
});

Deno.test('retrying an answered clarification does not answer the next question', async () => {
  const reply = claimed('tak');
  Object.assign(reply[0].payload.message, { reply_to_message: { text: 'Pytanie pogłębiające: czy lubisz kawę?' } });
  await withWorker([reply], async (call, requests) => {
    await call({ record: { id: 'inbox-1' } });
    assertEquals(requests.some(r => r.path === 'PATCH oracle_clarification_requests'), false);
  }, { oracle_clarification_requests: [{ id: 'answered' }] });
});
