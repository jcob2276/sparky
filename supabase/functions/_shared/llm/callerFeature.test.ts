import { assertEquals } from "https://deno.land/std@0.208.0/assert/mod.ts";
import { callerFeature } from "./callerFeature.ts";

Deno.test("callerFeature names the first edge function outside _shared", () => {
  const stack = [
    "Error",
    "    at callerFeature (file:///var/tmp/sb-compile-edge-runtime/source/supabase/functions/_shared/llm/callerFeature.ts:6:66)",
    "    at deepseekChat (file:///var/tmp/sb-compile-edge-runtime/source/supabase/functions/_shared/deepseek.ts:110:20)",
    "    at runRecap (file:///var/tmp/sb-compile-edge-runtime/source/supabase/functions/recap/weekly-recap.ts:80:9)",
  ].join("\n");
  assertEquals(callerFeature(stack), "recap");
});

Deno.test("callerFeature returns null without an edge function frame", () => {
  assertEquals(callerFeature("Error\n    at x (file:///tmp/a.ts:1:1)"), null);
  assertEquals(callerFeature(""), null);
});
