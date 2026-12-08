import { assertEquals } from "jsr:@std/assert";
import { ilikeTerm } from "./search.ts";

Deno.test("ilikeTerm strips characters that break PostgREST or() filters", () => {
  assertEquals(ilikeTerm("spotkanie (klient), 50%"), "spotkanie klient 50");
  assertEquals(ilikeTerm('"a.b"*c\\d:e_f'), "a b c d e f");
  assertEquals(ilikeTerm("()"), "");
});
