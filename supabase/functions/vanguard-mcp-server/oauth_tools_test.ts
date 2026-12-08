import { strict as assert } from "node:assert";
import { z } from "npm:zod@4.4.3";
import { createSparkyMcp } from "./server.ts";
import {
  defineTool,
  derivedUuid,
  resolveRange,
  ToolInputError,
} from "./tool.ts";

const secret = "local-test-secret";
const base = "https://ref.supabase.test";
const resource = `${base}/functions/v1/vanguard-mcp-server`;

function setup() {
  const seen: unknown[] = [];
  const handle = createSparkyMcp({
    secret: () => secret,
    allowedOrigins: () => [],
    today: () => "2026-12-08",
    worldState: () => Promise.resolve({}),
    calendar: () => Promise.resolve({}),
    oauth: () => ({ resource, authorizationServer: `${base}/auth/v1` }),
    tools: [
      defineTool({
        name: "echo_range",
        title: "Echo",
        description: "Test tool",
        input: z.strictObject({ from: z.iso.date().optional() }),
        run: (input) => {
          seen.push(input);
          return Promise.resolve(resolveRange(input, "2026-12-08"));
        },
      }),
      defineTool({
        name: "write_thing",
        title: "Write",
        description: "Test write",
        write: "additive",
        input: z.strictObject({}),
        run: () => Promise.reject(new Error("db exploded: secret detail")),
      }),
    ],
  });
  const call = (name: string, args: Record<string, unknown> = {}) =>
    handle(
      new Request(resource, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${secret}`,
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "tools/call",
          params: { name, arguments: args },
        }),
      }),
    ).then((response) => response.json());
  return { handle, call, seen };
}

Deno.test("advertises the Supabase authorization server to unauthenticated clients", async () => {
  const { handle } = setup();
  const denied = await handle(
    new Request(resource, { method: "POST", body: "{}" }),
  );
  assert.equal(denied.status, 401);
  assert.equal(
    denied.headers.get("WWW-Authenticate"),
    `Bearer realm="Sparky", resource_metadata="${resource}/.well-known/oauth-protected-resource"`,
  );
  await denied.body?.cancel();

  const metadata = await handle(
    new Request(`${resource}/.well-known/oauth-protected-resource`, {
      headers: { Origin: "https://claude.ai" },
    }),
  );
  assert.equal(metadata.status, 200);
  assert.equal(metadata.headers.get("Access-Control-Allow-Origin"), "*");
  assert.deepEqual(await metadata.json(), {
    resource,
    authorization_servers: [`${base}/auth/v1`],
    bearer_methods_supported: ["header"],
    resource_name: "Sparky",
  });
  const post = await handle(
    new Request(`${resource}/.well-known/oauth-protected-resource`, {
      method: "POST",
    }),
  );
  assert.equal(post.status, 405);
});

Deno.test("lists domain tools with write annotations", async () => {
  const { handle } = setup();
  const response = await handle(
    new Request(resource, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${secret}`,
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    }),
  );
  const { result } = await response.json();
  const byName = Object.fromEntries(
    result.tools.map((tool: { name: string }) => [tool.name, tool]),
  );
  assert.equal(byName.echo_range.annotations.readOnlyHint, true);
  assert.equal(byName.write_thing.annotations.readOnlyHint, false);
});

Deno.test("returns input errors to the client and hides internal failures", async () => {
  const { call, seen } = setup();
  const ok = await call("echo_range", { from: "2026-12-01" });
  assert.deepEqual(ok.result.structuredContent, {
    from: "2026-12-01",
    to: "2026-12-08",
  });
  const tooLong = await call("echo_range", { from: "2026-01-01" });
  assert.equal(tooLong.result.isError, true);
  assert.match(tooLong.result.content[0].text, /at most 92 days/);
  const failed = await call("write_thing");
  assert.equal(failed.result.isError, true);
  assert.doesNotMatch(failed.result.content[0].text, /secret detail/);
  assert.equal(seen.length, 2);
});

Deno.test("resolves default ranges and derives stable item ids", () => {
  assert.deepEqual(resolveRange({}, "2026-12-08"), {
    from: "2026-12-02",
    to: "2026-12-08",
  });
  assert.throws(
    () => resolveRange({ from: "2026-12-09", to: "2026-12-08" }, "2026-12-08"),
    ToolInputError,
  );
  const id = derivedUuid("5f0c8d8e-3b8a-4c3e-9d6f-0a1b2c3d4e5f", 0);
  assert.equal(id, derivedUuid("5f0c8d8e-3b8a-4c3e-9d6f-0a1b2c3d4e5f", 0));
  assert.notEqual(id, derivedUuid("5f0c8d8e-3b8a-4c3e-9d6f-0a1b2c3d4e5f", 1));
  assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/);
});

Deno.test("note search splits words and returns plain text", async () => {
  const { noteText, searchWords } = await import("./tools/notes.ts");
  assert.deepEqual(searchWords(" trening, (sen) "), ["trening", "sen"]);
  assert.deepEqual(searchWords(""), []);
  assert.deepEqual(
    noteText('<h1>Siema</h1><p>a&nbsp;b <img src="https://x?token=t"></p>'),
    { content: "Siema\na b [image]", content_truncated: false },
  );
  const long = noteText(`<p>${"x".repeat(2100)}</p>`);
  assert.equal(long.content_truncated, true);
  assert.equal(long.content.length, 2001);
});
