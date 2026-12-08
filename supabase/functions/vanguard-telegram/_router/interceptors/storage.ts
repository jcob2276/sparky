import { insertStreamRecord } from "../messageHelpers.ts";
import { runAntiAnalysisGuard } from "../../_handlers/antiAnalysis.ts";
import { inferVaultCategory, safeSendTelegram } from "../../_utils/helpers.ts";
import { inboxStepKey } from "../../../_shared/infra/telegram/inboxRun.ts";
import { logAuditEvent } from "../../../_shared/audit.ts";
import { MessageContext, MessageInterceptor } from "../interceptors.ts";

// 9. Stream record writer
export class StreamWriterInterceptor implements MessageInterceptor {
  name = "StreamWriterInterceptor";
  async handle(ctx: MessageContext): Promise<boolean> {
    if (ctx.mode !== "knowledge" && !ctx.streamRecordId) {
      const voiceDurationSec = ctx.voiceAttachment?.duration || 0;
      let voiceWpm: number | null = null;
      if (ctx.isVoice && voiceDurationSec > 0) {
        const wordCount = ctx.cleanText.trim().split(/\s+/).filter(Boolean).length;
        voiceWpm = Math.round(wordCount / (voiceDurationSec / 60));
      }

      // For free-form messages (mode='chat'), store as 'stream' in the DB
      // to keep metadata consistent — mode='chat' is a routing decision, not a stream type
      const dbMode = ctx.mode === "chat" ? "stream" : ctx.mode;
      const streamRes = await insertStreamRecord(
        ctx.cleanText,
        dbMode,
        ctx.isVoice,
        voiceDurationSec,
        voiceWpm,
        ctx.pendingReconciliation,
        ctx.chatId,
        ctx.messageId,
        ctx,
      );
      ctx.streamRecordId = streamRes.streamRecordId;
      ctx.streamSaveFailed = streamRes.streamSaveFailed;
      if (ctx.streamSaveFailed) {
        await safeSendTelegram(ctx.chatId, "❌ Nie udało się przetworzyć wiadomości. Spróbuj ponownie.", ctx.telegramToken);
        throw new Error("Nie udało się zapisać wiadomości w strumieniu");
      }
    }

    // Anti-analysis guard
    const hasCommandPrefix = /^(\?|!!|##|@|poprawka:)/i.test(ctx.text.trim());
    if (
      (ctx.mode === "stream" || ctx.mode === "chat") &&
      !hasCommandPrefix &&
      !ctx.pendingReconciliation &&
      ctx.cleanText.length >= 120
    ) {
      const intercepted = await runAntiAnalysisGuard(
        ctx.cleanText,
        ctx.chatId,
        ctx.supabase,
        ctx.telegramToken,
        ctx.deepseekApiKey,
        ctx.vanguardUserId,
      );
      if (intercepted) return true;
    }

    return false;
  }
}

// 11. Knowledge / corrections saver
export class KnowledgeSaverInterceptor implements MessageInterceptor {
  name = "KnowledgeSaverInterceptor";
  async handle(ctx: MessageContext): Promise<boolean> {
    if (ctx.mode !== "knowledge") return false;

    const lowerText = ctx.cleanText.toLowerCase().trim();
    const isIdentityUpdate = lowerText.startsWith("poprawka tożsamość:") || lowerText.startsWith("tożsamość:");
    const isPrefixPoprawka = /^(poprawka:|korekta:|zmiana:|aktualizacja:)/i.test(ctx.cleanText.trim());
    const isNaturalCorrection = /^(nie,\s*to\s*błąd|to\s*błąd|to\s*pomyłka|zmieniłem\s*zdanie)/i.test(ctx.cleanText.trim());
    const isGeneralPoprawka = !isIdentityUpdate && (isPrefixPoprawka || isNaturalCorrection);

    let rawContent = ctx.cleanText.trim();
    if (isIdentityUpdate) {
      rawContent = ctx.cleanText.replace(/^(poprawka tożsamość:|tożsamość:)/i, "").trim();
    } else if (isPrefixPoprawka) {
      rawContent = ctx.cleanText.replace(/^(poprawka:|korekta:|zmiana:|aktualizacja:)/i, "").trim();
    }

    const isBehavioral =
      isGeneralPoprawka &&
      /(nie mów|nie pisz|nie zaczynaj|nie używaj|styl|ton|forma odpowiedzi|odpowiadaj|pisz do mnie|mów do mnie)/i.test(
        rawContent,
      );

    if (isBehavioral) {
      await ctx.supabase.from("vanguard_preferences").upsert(
        {
          user_id: ctx.vanguardUserId,
          key: "custom_style_" + (inboxStepKey("style") ?? Date.now()),
          value: rawContent,
        },
        { onConflict: "user_id, key" },
      );
      await safeSendTelegram(ctx.chatId, `✍️ Przyjąłem uwagę do stylu: „${rawContent}”`, ctx.telegramToken);
      ctx.handlerResponded = true;
      return true;
    } else if (isIdentityUpdate) {
      await ctx.supabase
        .from("user_fundament")
        .upsert({ user_id: ctx.vanguardUserId, identity: rawContent }, { onConflict: "user_id" });
      await safeSendTelegram(ctx.chatId, `👤 Zaktualizowano fundament tożsamości: „${rawContent}”`, ctx.telegramToken);
      ctx.handlerResponded = true;
      return true;
    } else {
      const wordCount = rawContent.trim().split(/\s+/).filter(Boolean).length;
      const category = isGeneralPoprawka ? "lesson" : inferVaultCategory(rawContent);

      if (wordCount > 80 || isGeneralPoprawka) {
        ctx.deferredVaultIngest = { text: rawContent, category };

        logAuditEvent({
          eventType: "knowledge_ingest_deferred",
          severity: "info",
          message: isGeneralPoprawka
            ? "User correction deferred to vanguard-capture vault path"
            : "Long vault note deferred to vanguard-capture vault path",
          metadata: { category, length: rawContent.length, source: "telegram" },
        }).catch((e: unknown) => console.warn("[telegram] audit log failed:", e));
      }
    }
    return false;
  }
}
