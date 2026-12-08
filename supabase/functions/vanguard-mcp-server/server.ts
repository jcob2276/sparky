import { createHash, timingSafeEqual } from "node:crypto";
import {
  createMcpHandler,
  McpServer,
} from "npm:@modelcontextprotocol/server@2.4.0";
import { type CoreReads, registerTools } from "./registry.ts";

export type { TaskProposalInput } from "./registry.ts";

interface SparkyMcpOptions extends Omit<CoreReads, "tasks"> {
  secret: () => string | undefined;
  ownerSession?: (request: Request) => Promise<boolean>;
  activeAccessToken?: (token: string) => Promise<boolean>;
  manageAccessTokens?: (request: Request) => Promise<Response>;
  tasks?: CoreReads["tasks"] & {
    manage: (request: Request) => Promise<Response>;
  };
  allowedOrigins: () => string[];
  /** OAuth protected-resource metadata (RFC 9728) for clients such as claude.ai. */
  oauth?: () => { resource: string; authorizationServer: string } | undefined;
}

const METADATA_PATH = "/.well-known/oauth-protected-resource";

function tokenMatches(header: string, secret: string): boolean {
  const match = /^Bearer ([^\s,]+)$/i.exec(header);
  if (!match) return false;
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(match[1]), digest(secret));
}

export function createSparkyMcp(options: SparkyMcpOptions) {
  const handler = createMcpHandler(() => {
    const server = new McpServer(
      { name: "sparky", title: "Sparky", version: "3.0.0" },
      { capabilities: { tools: {} } },
    );
    registerTools(server, options);
    return server;
  }, { legacy: "stateless", maxRequestBodySize: 64 * 1024 });

  function protectedResourceMetadata() {
    const oauth = options.oauth?.();
    if (!oauth) return new Response(null, { status: 404 });
    return Response.json({
      resource: oauth.resource,
      authorization_servers: [oauth.authorizationServer],
      bearer_methods_supported: ["header"],
      resource_name: "Sparky",
    }, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, max-age=3600",
      },
    });
  }

  return async (request: Request): Promise<Response> => {
    if (new URL(request.url).pathname.endsWith(METADATA_PATH)) {
      return request.method === "GET" || request.method === "HEAD"
        ? protectedResourceMetadata()
        : new Response(null, { status: 405, headers: { Allow: "GET" } });
    }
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
      headers.set("Access-Control-Allow-Methods", "POST, GET, DELETE, OPTIONS");
      headers.set(
        "Access-Control-Allow-Headers",
        "Authorization, Content-Type, apikey, x-client-info, MCP-Protocol-Version, MCP-Method, MCP-Name",
      );
      return new Response(null, { status: 204, headers });
    }

    function unauthorized() {
      const resource = options.oauth?.()?.resource;
      headers.set(
        "WWW-Authenticate",
        resource
          ? `Bearer realm="Sparky", resource_metadata="${resource}${METADATA_PATH}"`
          : 'Bearer realm="Sparky"',
      );
      return Response.json({ error: "Unauthorized" }, { status: 401, headers });
    }

    function withHeaders(response: Response) {
      const responseHeaders = new Headers(response.headers);
      for (const [key, value] of headers) responseHeaders.set(key, value);
      return new Response(response.body, {
        status: response.status,
        headers: responseHeaders,
      });
    }

    try {
      const secret = options.secret();
      const authorization = request.headers.get("Authorization") ?? "";
      const path = new URL(request.url).pathname;
      const isTokenManagement = path.endsWith("/tokens");
      const isProposalManagement = path.endsWith("/proposals");
      const isManagement = isTokenManagement || isProposalManagement;
      const manage = isTokenManagement
        ? options.manageAccessTokens
        : options.tasks?.manage;
      const sharedSecretAuthorized = Boolean(
        secret && tokenMatches(authorization, secret),
      );
      const ownerAuthorized = (isManagement || !sharedSecretAuthorized) &&
        /^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(
          authorization,
        ) &&
        await options.ownerSession?.(request);

      if (isManagement) {
        if (!ownerAuthorized || !manage) {
          return unauthorized();
        }
        if (Number(request.headers.get("Content-Length")) > 2_048) {
          return new Response(null, { status: 413, headers });
        }
        return withHeaders(await manage(request));
      }

      if (!sharedSecretAuthorized && !ownerAuthorized) {
        const personalToken = /^Bearer (spmcp_[A-Za-z0-9_-]{43})$/i.exec(
          authorization,
        )?.[1];
        if (
          !personalToken || !await options.activeAccessToken?.(personalToken)
        ) return unauthorized();
      }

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
      return withHeaders(response);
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
