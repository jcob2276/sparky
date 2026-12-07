import { createHash, randomBytes } from "node:crypto";
import { z } from "npm:zod@4.4.3";
import { getVanguardUserId } from "../_shared/constants.ts";
import {
  createServiceClient,
  resolveUserScope,
  safeExecute,
} from "../_shared/supabase.ts";

const tokenFields = "id,label,created_at,expires_at,revoked_at";
const labelInput = z.strictObject({ label: z.string().trim().min(1).max(80) });
const revokeInput = z.strictObject({ id: z.uuid() });

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function activeAccessToken(token: string): Promise<boolean> {
  const match = await safeExecute(
    createServiceClient().from("sparky_mcp_access_tokens")
      .select("id").eq("user_id", getVanguardUserId()).eq(
        "token_hash",
        hashToken(token),
      )
      .is("revoked_at", null).gt("expires_at", new Date().toISOString())
      .maybeSingle(),
  );
  return Boolean(match);
}

export async function ownerSession(request: Request): Promise<boolean> {
  try {
    const session = await resolveUserScope(request);
    return !session.isServiceRole && session.userId === getVanguardUserId();
  } catch {
    return false;
  }
}

export async function manageAccessTokens(request: Request): Promise<Response> {
  const db = createServiceClient();
  const userId = getVanguardUserId();
  if (request.method === "GET") {
    const tokens = await safeExecute(
      db.from("sparky_mcp_access_tokens").select(tokenFields)
        .eq("user_id", userId).is("revoked_at", null).gt(
          "expires_at",
          new Date().toISOString(),
        )
        .order("created_at", { ascending: false }).limit(50),
    );
    return Response.json({ tokens });
  }
  if (request.method !== "POST" && request.method !== "DELETE") {
    return new Response(null, {
      status: 405,
      headers: { Allow: "GET, POST, DELETE" },
    });
  }
  const input = await request.json().catch(() => null);
  if (request.method === "DELETE") {
    const parsed = revokeInput.safeParse(input);
    if (!parsed.success) {
      return Response.json({ error: "Invalid token ID" }, { status: 400 });
    }
    const updated = await safeExecute(
      db.from("sparky_mcp_access_tokens")
        .update({ revoked_at: new Date().toISOString() }).eq("user_id", userId)
        .eq("id", parsed.data.id).is("revoked_at", null).select("id")
        .maybeSingle(),
    );
    return updated
      ? Response.json({ revoked: true })
      : Response.json({ error: "Token not found" }, { status: 404 });
  }

  const parsed = labelInput.safeParse(input);
  if (!parsed.success) {
    return Response.json({ error: "Invalid token label" }, { status: 400 });
  }
  const token = `spmcp_${randomBytes(32).toString("base64url")}`;
  const expiresAt = new Date(Date.now() + 30 * 86_400_000).toISOString();
  const metadata = await safeExecute(
    db.from("sparky_mcp_access_tokens").insert({
      user_id: userId,
      label: parsed.data.label,
      token_hash: hashToken(token),
      expires_at: expiresAt,
    }).select(tokenFields).single(),
  );
  return Response.json({ ...metadata, token }, { status: 201 });
}
