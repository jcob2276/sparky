import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { chunkText } from "./chunk.ts";

Deno.test("krótka wiadomość zostaje w całości", () => {
  assertEquals(chunkText("cześć"), ["cześć"]);
});

Deno.test("długa wiadomość dzieli się na części mieszczące się w Telegramie", () => {
  const text = Array.from({ length: 200 }, (_, i) => `linia ${i} ${"x".repeat(40)}`).join("\n");
  const chunks = chunkText(text);
  assert(chunks.length > 1);
  assert(chunks.every((c) => c.length <= 4096));
  assertEquals(chunks.join("\n"), text);
});
