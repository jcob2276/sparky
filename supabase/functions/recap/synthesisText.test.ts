import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { extractSynthesisText } from "./synthesisFormatting.ts";

Deno.test("synteza nigdy nie wysyła roboczych notatek modelu", () => {
  assertEquals(extractSynthesisText({ content: "", reasoning_content: "Let me build..." }), "");
  assertEquals(extractSynthesisText({ content: " TYDZIEŃ " }), "TYDZIEŃ");
});
