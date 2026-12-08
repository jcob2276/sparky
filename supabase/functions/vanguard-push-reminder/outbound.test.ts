import { assertEquals } from "https://deno.land/std@0.208.0/assert/mod.ts";
import { telegramOutboxRow } from "./outbound.ts";

Deno.test("telegramOutboxRow matches the outbound_messages schema", () => {
  const row = telegramOutboxRow({
    userId: "u1",
    chatId: "12345",
    text: "hej",
    priority: 10,
    dedupeKey: "obligation:o1:2026-12-08:-3",
    sendAfter: "2026-12-08T10:00:00.000Z",
    markdown: true,
  });
  assertEquals(row.chat_id, 12345);
  assertEquals(row.priority, 10);
  assertEquals(row.payload, { method: "sendMessage", body: { chat_id: 12345, text: "hej", parse_mode: "Markdown" } });
  assertEquals("content" in row, false);
});

Deno.test("telegramOutboxRow leaves Markdown off by default", () => {
  const row = telegramOutboxRow({ userId: "u1", chatId: 1, text: "x", priority: 12, dedupeKey: "k", sendAfter: "t" });
  assertEquals(row.payload.body, { chat_id: 1, text: "x" });
});
