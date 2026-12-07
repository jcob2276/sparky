import { createHash, timingSafeEqual } from "node:crypto";
import {
  createMcpHandler,
  McpServer,
} from "npm:@modelcontextprotocol/server@2.4.0";
import { z } from "npm:zod@4.4.3";

type ToolData = Record<string, unknown>;

interface SparkyMcpOptions {
  secret: () => string | undefined;
  ownerSession?: (request: Request) => Promise<boolean>;
  allowedOrigins: () => string[];
  today: () => string;
  worldState: (date: string) => Promise<ToolData>;
  calendar: (date: string, includeTitles: boolean) => Promise<ToolData>;
}

const readOnly = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};
const dateInput = z.iso.date().optional().describe(
  "Calendar date (YYYY-MM-DD) in Europe/Warsaw. Defaults to today.",
);

function result(data: ToolData) {
  return {
    structuredContent: data,
    content: [{ type: "text" as const, text: JSON.stringify(data) }],
  };
}

async function runTool(read: () => Promise<ToolData>) {
  try {
    return result(await read());
  } catch (error) {
    console.error(
      "[sparky-mcp] Read failed:",
      error instanceof Error ? error.name : "Unknown",
    );
    return {
      isError: true,
      content: [{
        type: "text" as const,
        text: "Sparky could not read this data. Try again later.",
      }],
    };
  }
}

function tokenMatches(header: string, secret: string): boolean {
  const match = /^Bearer ([^\s,]+)$/i.exec(header);
  if (!match) return false;
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(match[1]), digest(secret));
}

export function createSparkyMcp(options: SparkyMcpOptions) {
  const handler = createMcpHandler(() => {
    const server = new McpServer(
      { name: "sparky", title: "Sparky", version: "2.0.0" },
      { capabilities: { tools: {} } },
    );

    server.registerTool(
      "get_world_state",
      {
        title: "Daily state",
        description:
          "Read Sparky’s daily snapshot of sleep, recovery, activity, nutrition and task execution. Check source, freshness, and missing values before drawing conclusions.",
        inputSchema: z.strictObject({ date: dateInput }),
        annotations: readOnly,
      },
      ({ date }) => runTool(() => options.worldState(date ?? options.today())),
    );

    server.registerTool(
      "get_calendar_agenda",
      {
        title: "Calendar agenda",
        description:
          "Read already-synced calendar events overlapping a Warsaw date. Results come from a stored snapshot; an empty list cannot establish live availability. Event titles are included only upon request.",
        inputSchema: z.strictObject({
          date: dateInput,
          include_titles: z.boolean().optional().describe(
            "Include calendar event titles. Defaults to false.",
          ),
        }),
        annotations: readOnly,
      },
      ({ date, include_titles }) =>
        runTool(() =>
          options.calendar(date ?? options.today(), include_titles ?? false)
        ),
    );

    return server;
  }, { legacy: "stateless", maxRequestBodySize: 64 * 1024 });

  return async (request: Request): Promise<Response> => {
    const origin = request.headers.get("Origin");
    const headers = new Headers({
      "Cache-Control": "no-store",
      Vary: "Origin",
    });
    if (origin && !options.allowedOrigins().includes(origin)) {
      return new Response(null, { status: 403, headers });
    }
    if (origin) headers.set("Access-Control-Allow-Origin", origin);
    if (request.method === "OPTIONS") {
      headers.set("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
      headers.set(
        "Access-Control-Allow-Headers",
        "Authorization, Content-Type, apikey, x-client-info, MCP-Protocol-Version, MCP-Method, MCP-Name",
      );
      return new Response(null, { status: 204, headers });
    }

    const secret = options.secret();
    const authorization = request.headers.get("Authorization") ?? "";
    const sharedSecretAuthorized = Boolean(
      secret && tokenMatches(authorization, secret),
    );
    const ownerAuthorized = !sharedSecretAuthorized &&
      /^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(
        authorization,
      ) &&
      await options.ownerSession?.(request);
    if (!sharedSecretAuthorized && !ownerAuthorized) {
      headers.set("WWW-Authenticate", 'Bearer realm="Sparky"');
      return Response.json({ error: "Unauthorized" }, { status: 401, headers });
    }

    try {
      // Older API scripts request a single JSON response without advertising SSE.
      const legacyJson = request.method === "POST" &&
        !request.headers.has("MCP-Method") &&
        !request.headers.has("MCP-Protocol-Version") &&
        !request.headers.get("Accept")?.includes("text/event-stream");
      if (legacyJson) {
        const inputHeaders = new Headers(request.headers);
        inputHeaders.set("Accept", "application/json, text/event-stream");
        request = new Request(request, { headers: inputHeaders });
      }
      const response = await handler.fetch(request);
      if (
        legacyJson &&
        response.headers.get("Content-Type")?.startsWith("text/event-stream")
      ) {
        const frames = (await response.text()).split(/\r?\n\r?\n/);
        const frame = frames.findLast((event) => /^data:/m.test(event));
        if (!frame) throw new Error("Missing MCP response");
        const data = frame.split(/\r?\n/).filter((line) =>
          line.startsWith("data:")
        )
          .map((line) => line.slice(5).trimStart()).join("\n");
        headers.set("Content-Type", "application/json");
        return new Response(data, { status: response.status, headers });
      }
      const responseHeaders = new Headers(response.headers);
      for (const [key, value] of headers) responseHeaders.set(key, value);
      return new Response(response.body, {
        status: response.status,
        headers: responseHeaders,
      });
    } catch (error) {
      console.error(
        "[sparky-mcp] Request failed:",
        error instanceof Error ? error.name : "Unknown",
      );
      return Response.json({ error: "Internal server error" }, {
        status: 500,
        headers,
      });
    }
  };
}
