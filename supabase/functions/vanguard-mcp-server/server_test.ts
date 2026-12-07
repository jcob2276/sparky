import { strict as assert } from "node:assert";
import { createSparkyMcp } from "./server.ts";

const secret = "local-test-secret";
const today = "2026-12-07";
const allowedOrigin = "https://sparky.test";
const protocol2025 = "2025-11-25";
const url = "https://sparky.test/mcp";

function setup() {
  const calls: unknown[] = [];
  const handle = createSparkyMcp({
    secret: () => secret,
    allowedOrigins: () => [allowedOrigin],
    today: () => today,
    worldState: (date) => {
      calls.push(["state", date]);
      return Promise.resolve({ date });
    },
    calendar: (date, titles) => {
      calls.push(["calendar", date, titles]);
      return Promise.resolve({ date, events: [] });
    },
  });
  const post = (
    method: string,
    params?: Record<string, unknown>,
    initHeaders: Record<string, string> = {},
    notification = false,
  ) =>
    handle(
      new Request(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${secret}`,
          ...initHeaders,
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          ...(!notification && { id: 1 }),
          method,
          params,
        }),
      }),
    );
  return { calls, post };
}

Deno.test("authenticates before parsing input or querying and denies an untrusted browser origin", async () => {
  const { calls, post } = setup();
  const unauthorized = await post("tools/call", {}, {
    Authorization: "Bearer wrong",
  });
  assert.equal(unauthorized.status, 401);
  assert.match(unauthorized.headers.get("WWW-Authenticate") ?? "", /^Bearer/);
  const forbidden = await post("tools/list", {}, {
    Origin: "https://untrusted.test",
  });
  assert.equal(forbidden.status, 403);
  const allowed = await post("tools/list", {}, { Origin: allowedOrigin });
  assert.equal(
    allowed.headers.get("Access-Control-Allow-Origin"),
    allowedOrigin,
  );
  await allowed.body?.cancel();
  assert.deepEqual(calls, []);
});

Deno.test("initializes older MCP clients and acknowledges initialized notifications", async () => {
  const { post } = setup();
  const hello = await post("initialize", {
    clientInfo: { name: "test-client", version: "1.0.0" },
    protocolVersion: protocol2025,
    capabilities: {},
  });
  assert.equal(hello.status, 200);
  assert.equal(hello.headers.get("Cache-Control"), "no-store");
  const payload = await hello.json();
  assert.equal(payload.result.protocolVersion, protocol2025);
  assert.equal(payload.result.serverInfo.name, "sparky");
  const headers = {
    Accept: "application/json, text/event-stream",
    "MCP-Protocol-Version": protocol2025,
  };
  assert.equal(
    (await post("notifications/initialized", undefined, headers, true)).status,
    202,
  );
  const list = await post("tools/list", {}, headers);
  const body = await list.text();
  assert.match(body, /get_world_state/);
  assert.match(body, /get_calendar_agenda/);
});

Deno.test("preserves JSON tools calls and validates dates and arguments before reading", async () => {
  const { calls, post } = setup();
  const request = await post("tools/call", { name: "get_world_state" }, {
    Accept: "*/*",
  });
  const { result } = await request.json();
  assert.deepEqual(result.structuredContent, { date: today });
  assert.deepEqual(
    JSON.parse(result.content[0].text),
    result.structuredContent,
  );
  const calendar = await post("tools/call", { name: "get_calendar_agenda" });
  assert.equal(calendar.status, 200);
  await calendar.body?.cancel();
  for (
    const args of [{ date: "2026-02-29" }, {
      date: "2026-12-07",
      user_id: "another",
    }]
  ) {
    const response = await post("tools/call", {
      name: "get_world_state",
      arguments: args,
    });
    const envelope = await response.json();
    assert.ok(envelope.error || envelope.result?.isError);
  }
  assert.deepEqual(calls, [["state", today], ["calendar", today, false]]);
});

Deno.test("serves the modern MCP revision without a session", async () => {
  const { calls, post } = setup();
  const version = "2026-07-28";
  const meta = {
    "io.modelcontextprotocol/protocolVersion": version,
    "io.modelcontextprotocol/clientCapabilities": {},
    "io.modelcontextprotocol/clientInfo": {
      name: "test-client",
      version: "1.0.0",
    },
  };
  const discover = await post("server/discover", { _meta: meta }, {
    Accept: "application/json, text/event-stream",
    "MCP-Method": "server/discover",
    "MCP-Protocol-Version": version,
  });
  assert.equal(discover.status, 200, await discover.clone().text());
  assert.equal(discover.headers.get("MCP-Session-Id"), null);
  const discovery = await discover.json();
  assert.ok(discovery.result?.capabilities?.tools);
  const response = await post("tools/call", {
    name: "get_calendar_agenda",
    arguments: { date: "2026-12-08", include_titles: true },
    _meta: meta,
  }, {
    Accept: "application/json, text/event-stream",
    "MCP-Method": "tools/call",
    "MCP-Protocol-Version": version,
    "MCP-Name": "get_calendar_agenda",
  });
  assert.equal(response.status, 200, await response.clone().text());
  assert.deepEqual((await response.json()).result.structuredContent, {
    date: "2026-12-08",
    events: [],
  });
  assert.deepEqual(calls, [["calendar", "2026-12-08", true]]);
});

Deno.test("rejects oversized requests and keeps data reads out of protocol errors", async () => {
  const { calls, post } = setup();
  const oversized = await post("tools/call", {
    arguments: { text: "x".repeat(65_536) },
  });
  assert.equal(oversized.status, 413);
  const unknown = await post("tools/call", { name: "unknown" });
  const result = await unknown.json();
  assert.ok(result.error || result.result?.isError);
  assert.deepEqual(calls, []);
});

Deno.test("checks an owner session without accepting an unverified JWT", async () => {
  const calls: string[] = [];
  const handle = createSparkyMcp({
    secret: () => undefined,
    ownerSession: (request) => {
      const header = request.headers.get("Authorization") ?? "";
      calls.push(header);
      return Promise.resolve(header === "Bearer fake.owner.session");
    },
    allowedOrigins: () => [allowedOrigin],
    today: () => today,
    worldState: () => Promise.resolve({}),
    calendar: () => Promise.resolve({}),
  });
  const request = (token: string) =>
    handle(
      new Request(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          Origin: allowedOrigin,
        },
        body: JSON.stringify({ jsonrpc: "2.0", method: "tools/list", id: 1 }),
      }),
    );
  assert.equal((await request("random")).status, 401);
  assert.equal((await request("fake.other.session")).status, 401);
  const response = await request("fake.owner.session");
  assert.equal(response.status, 200);
  assert.ok(
    (await response.json()).result.tools.some(({ name }: { name: string }) =>
      name === "get_world_state"
    ),
  );
  assert.deepEqual(calls, [
    "Bearer fake.other.session",
    "Bearer fake.owner.session",
  ]);
});

Deno.test("client credentials can propose but only an owner session can decide", async () => {
  const personal = `spmcp_${"a".repeat(43)}`;
  const events: string[] = [];
  let active = true;
  const handle = createSparkyMcp({
    secret: () => secret,
    ownerSession: (request) =>
      Promise.resolve(
        request.headers.get("Authorization") === "Bearer fake.owner.session",
      ),
    activeAccessToken: (token) => Promise.resolve(active && token === personal),
    allowedOrigins: () => [],
    today: () => today,
    worldState: () => Promise.resolve({}),
    calendar: () => Promise.resolve({}),
    tasks: {
      open: () => Promise.resolve({ tasks: [] }),
      propose: ({ title }) => {
        events.push(`proposed:${title}`);
        return Promise.resolve({ status: "pending" });
      },
      get: () => Promise.resolve({ status: "pending" }),
      manage: () => {
        events.push("decided");
        return Promise.resolve(Response.json({ status: "approved" }));
      },
    },
  });
  const call = (path: string, token: string, payload: unknown) =>
    handle(
      new Request(`${url}${path}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      }),
    );
  const proposal = {
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: {
      name: "propose_task",
      arguments: {
        request_id: "00000000-0000-4000-8000-000000000001",
        title: "Test",
      },
    },
  };
  const pending = await call("", personal, proposal);
  assert.equal(
    (await pending.json()).result.structuredContent.status,
    "pending",
  );
  assert.equal((await call("/proposals", personal, {})).status, 401);
  assert.equal((await call("/proposals", secret, {})).status, 401);
  assert.equal(
    (await call("/proposals", "fake.owner.session", {})).status,
    200,
  );
  active = false;
  assert.equal((await call("", personal, proposal)).status, 401);
  assert.deepEqual(events, ["proposed:Test", "decided"]);
});
