/**
 * @function vanguard-outbox-sender
 * @trigger DB trigger na wstawienie nowego rekordu w outbound_messages (async via pg_net)
 * @role Asynchroniczny nadawca wiadomości z kolejki outbox: odbiera żądania, wysyła do Telegram API i aktualizuje status.
 * @reads outbound_messages
 * @writes outbound_messages (status, error_log, attempts)
 * @calls api.telegram.org
 * @status active
 */
import { serveJson } from "../_shared/http.ts";
import { logCriticalError } from "../_shared/errorLogging.ts";
import { callTelegramMethod, sanitizeOutboundText } from "../_shared/telegram.ts";
import { chunkText } from "../_shared/infra/telegram/chunk.ts";
// Force upload of domain package for shared dependencies
import type {} from "@vanguard/domain";

// This handler deliberately never throws to serveJson's top-level catch (which would
// return 401/500) — it always resolves 200 so the pg_net outbox trigger doesn't retry
// indefinitely on a domain-level failure. Errors are caught, logged to both
// outbound_messages and audit_events, and swallowed here instead.
Deno.serve(serveJson(async (req, ctx) => {
  const supabase = ctx.supabase;
  let recordId: string | null = null;
  try {
    const payload = await req.clone().json();
    const { record } = payload;

    if (!record || !record.id || !record.payload) {
      return { error: "Invalid payload structure" };
    }

    recordId = record.id;

    // If message is scheduled for the future, keep it pending for vanguard-push-reminder to deliver
    if (record.send_after) {
      const sendAfterTime = new Date(record.send_after).getTime();
      if (sendAfterTime > Date.now() + 5000) {
        console.log(`[outbox-sender] message ${recordId} scheduled for future (${record.send_after}), keeping pending`);
        return { ok: true, scheduled: true };
      }
    }

    const token = Deno.env.get("TELEGRAM_BOT_TOKEN") || "";
    if (!token) {
      throw new Error("TELEGRAM_BOT_TOKEN is not configured");
    }

    // 1. Mark status as 'processing' (atomic lease to prevent race condition with cron)
    const { data: leased, error: startError } = await supabase
      .from("outbound_messages")
      .update({ status: "processing", attempts: (record.attempts || 0) + 1, updated_at: new Date().toISOString() })
      .eq("id", recordId)
      .eq("status", "pending")
      .select("id")
      .maybeSingle();

    if (startError) {
      console.error(`[outbox-sender] failed to set processing status for ${recordId}:`, startError);
      return { error: startError.message };
    }

    if (!leased) {
      console.log(`[outbox-sender] message ${recordId} already claimed or sent by another process, skipping duplicate`);
      return { ok: true, skipped: true };
    }

    console.log(`[outbox-sender] sending outbox item: ${recordId}, method: ${record.payload.method}`);

    // 2. Call Telegram Bot API
    const method = record.payload.method || "sendMessage";
    const body = { ...(record.payload.body || {}) };
    if (typeof body.text === "string") {
      body.text = sanitizeOutboundText(body.text);
    }

    // Telegram odrzuca wiadomości dłuższe niż 4096 znaków; klawiatura idzie z ostatnią częścią.
    const chunks = method === "sendMessage" && typeof body.text === "string" ? chunkText(body.text) : null;
    const bodies = chunks
      ? chunks.map((text, i) => ({ ...body, text, reply_markup: i === chunks.length - 1 ? body.reply_markup : undefined }))
      : [body];

    for (const part of bodies) {
      let responseData = await callTelegramMethod(token, method, part);

      // Same fallback as the direct-send path (_utils/helpers.ts): if parse_mode was set and
      // Telegram rejected it (e.g. unclosed Markdown entities from an LLM-generated recap),
      // retry once as plain text instead of leaving the whole message stuck in 'failed'.
      if (!responseData.ok && part.parse_mode) {
        console.warn(`[outbox-sender] send with parse_mode failed, retrying as plain text: ${responseData.description}`);
        const { parse_mode: _parseMode, ...bodyWithoutParseMode } = part;
        responseData = await callTelegramMethod(token, method, bodyWithoutParseMode);
      }

      if (!responseData.ok) {
        throw new Error(`Telegram API failed: ${responseData.description || "unknown error"}`);
      }
    }

    // 3. Mark status as 'sent'
    const { error: endError } = await supabase
      .from("outbound_messages")
      .update({ status: "sent", updated_at: new Date().toISOString() })
      .eq("id", recordId);

    if (endError) {
      console.error(`[outbox-sender] failed to set sent status for ${recordId}:`, endError);
    }

    return { ok: true };

  } catch (err) {
    console.error("[outbox-sender] processing failed:", err);

    if (recordId) {
      try {
        const trace = err instanceof Error ? `${err.name}: ${err.message}\n${err.stack}` : String(err);
        await supabase
          .from("outbound_messages")
          .update({
            status: "failed",
            error_log: trace,
            updated_at: new Date().toISOString()
          })
          .eq("id", recordId);
      } catch (dbErr: unknown) {
        console.error('[outbox-sender] db update failure:', dbErr);
      }
    }

    await logCriticalError({
      area: "outbox-sender",
      error: err,
      message: `Telegram outbox sender error for record: ${recordId}`,
    });

    return "Error processed";
  }
}, { auth: 'service' }));
