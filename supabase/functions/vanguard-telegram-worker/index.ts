/**
 * @function vanguard-telegram-worker
 * @trigger DB trigger na wstawienie nowego rekordu w vanguard_telegram_inbox (async), watchdog, VPS po transkrypcji
 * @role Asynchroniczny procesor Telegrama: przetwarza wiadomości i callbacki z kolejki inbox.
 * @reads vanguard_telegram_inbox, vanguard_stream, daily_reconciliations
 * @writes vanguard_telegram_inbox (przez RPC claim/complete/fail_telegram_inbox)
 * @calls api.telegram.org (poprzez send.ts), deepseek-v4-flash, Gemini audio (zapasowy model po awarii)
 * @consumer Wynik działania procesora (odpowiedź do użytkownika na Telegramie)
 * @status active
 */
import { serveJson } from "../_shared/http.ts";
import { requireServiceRole } from "../_shared/auth.ts";
import { createTelegramContext } from "../vanguard-telegram/_router/config.ts";
import { handleCallbackQuery } from "../vanguard-telegram/_router/callbacks.ts";
import { handleIncomingMessage } from "../vanguard-telegram/_router/messages.ts";
import { logCriticalError } from "../_shared/errorLogging.ts";
import { withInboxRun } from "../_shared/infra/telegram/inboxRun.ts";

type ClaimedInbox = {
  id: string;
  payload: Record<string, unknown>;
  attempts: number;
  lease_token: string;
};

// Same "always 200" design as vanguard-outbox-sender — the async DB trigger must not see
// a non-2xx or it retries indefinitely. Errors are caught, logged, and swallowed here.
Deno.serve(serveJson(async (req, ctx) => {
  // Wąski sekret VPS-a (przekazanie przetranskrybowanej głosówki); pusty/krótki sekret nigdy nie pasuje.
  const archiveSecret = Deno.env.get("ARCHIVE_SECRET") ?? "";
  const isArchiveSecret = archiveSecret.length >= 32 && req.headers.get("x-archive-secret") === archiveSecret;
  // Bez sekretu VPS wymagany jest klucz service-role (wywołanie z triggera bazy).
  const denied = isArchiveSecret ? null : requireServiceRole(req);
  if (denied) return denied;

  const supabase = ctx.supabase;
  let recordId: string | null = null;
  let leaseToken: string | null = null;
  try {
    const { record, lease_token } = await req.clone().json();
    if (!record?.id) return { error: "Invalid payload structure" };
    recordId = record.id;

    // 1. Przejmij rekord; lease_token z VPS-a kontynuuje jego próbę zamiast zaczynać nową.
    const { data: claimed, error: claimError } = await supabase
      .rpc("claim_telegram_inbox", { p_id: recordId, p_token: lease_token ?? null })
      .maybeSingle();

    if (claimError) {
      console.error(`[telegram-worker] failed to claim ${recordId}:`, claimError);
      return { error: claimError.message };
    }
    if (!claimed) {
      console.log(`[telegram-worker] inbox id ${recordId} already claimed or finished, skipping`);
      return { ok: true, skipped: true };
    }

    const inbox = claimed as ClaimedInbox;
    leaseToken = inbox.lease_token;
    console.log(`[telegram-worker] started processing inbox id: ${recordId} (attempt ${inbox.attempts})`);

    const telegramCtx = { ...createTelegramContext(), inboxRecordId: inbox.id };
    await withInboxRun(inbox.id, async () => {
      if (inbox.payload.callback_query) {
        await handleCallbackQuery(inbox.payload.callback_query as never, telegramCtx);
      } else if (inbox.payload.message) {
        await handleIncomingMessage(inbox.payload.message as never, telegramCtx);
      }
    });

    // 2. Zakończ; utracony lease nie cofa wykonanej pracy, więc tylko go odnotuj.
    const complete = () => supabase.rpc("complete_telegram_inbox", { p_id: recordId, p_token: leaseToken });
    let { data: completed, error: endError } = await complete();
    // Nieodnotowane zakończenie ponowiłoby całą wiadomość, więc przejściowy błąd zasługuje na drugą próbę.
    if (endError) ({ data: completed, error: endError } = await complete());
    if (endError || !completed) {
      console.error(`[telegram-worker] failed to complete ${recordId}:`, endError ?? "lease lost");
    }

    return { ok: true };

  } catch (err) {
    console.error("[telegram-worker] processing failed:", err);

    if (recordId && leaseToken) {
      const trace = err instanceof Error ? `${err.name}: ${err.message}\n${err.stack}` : String(err);
      const { error: failError } = await supabase
        .rpc("fail_telegram_inbox", { p_id: recordId, p_token: leaseToken, p_error: trace });
      if (failError) console.error("[telegram-worker] db update failure:", failError);
    }

    await logCriticalError({
      area: "telegram-worker",
      error: err,
      message: `Telegram worker processing error for record: ${recordId}`,
    });

    return "Error processed";
  }
}, { auth: 'none' }));
