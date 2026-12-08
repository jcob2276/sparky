import { safeSendTelegram } from "../../_utils/helpers.ts";
import { DEFAULT_REPLY_KEYBOARD, FOOD_APP_ONLY_MESSAGE } from "../../_utils/constants.ts";
import { handleKeepCommand } from "../commands.ts";
import { MessageContext, MessageInterceptor } from "../interceptors.ts";

// 1. Photo handling
export class PhotoInterceptor implements MessageInterceptor {
  name = "PhotoInterceptor";
  async handle(ctx: MessageContext): Promise<boolean> {
    const photo = ctx.message.photo;
    if (photo && photo.length > 0) {
      await safeSendTelegram(ctx.chatId, FOOD_APP_ONLY_MESSAGE, ctx.telegramToken, { reply_markup: DEFAULT_REPLY_KEYBOARD });
      return true;
    }
    return false;
  }
}

// 2. Voice/audio: transkrybuje wyłącznie VPS (kolejka pgmq) i przekazuje tu gotowy tekst.
export class TranscriptionInterceptor implements MessageInterceptor {
  name = "TranscriptionInterceptor";
  async handle(ctx: MessageContext): Promise<boolean> {
    if (!ctx.isVoice) return false;
    // Bez tekstu przebieg kończy się błędem, a watchdog oddaje rekord do kolejki VPS.
    if (!ctx.text.trim()) throw new Error("Voice message reached Edge without a VPS transcription");
    ctx.cleanText = ctx.text;

    // Głosowa odpowiedź na prośbę o notatkę zapisuje notatkę, zanim tekst trafi do streamu.
    const replyTo = ctx.message.reply_to_message?.text ?? "";
    if (replyTo.includes("Notatka") || replyTo.includes("Vanguard Keep")) {
      await handleKeepCommand(ctx.text, ctx.chatId, ctx.telegramToken, ctx.supabase, ctx.vanguardUserId, true);
      return true;
    }
    return false;
  }
}
