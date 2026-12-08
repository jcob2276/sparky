import { assertEquals } from "https://deno.land/std@0.208.0/assert/mod.ts";
import { deterministicTodoParse } from "./todoParse.ts";

// 2026-12-08 is a Tuesday.
const TODAY = "2026-12-08";
const parse = (text: string) => deterministicTodoParse(text, TODAY);

Deno.test("todoParse: 'dziś' with a Polish letter sets today's date", () => {
  assertEquals(parse("kupić mleko dziś")?.due_date, TODAY);
  assertEquals(parse("kupić mleko dziś")?.title, "kupić mleko");
  assertEquals(parse("dziś kupić mleko")?.title, "kupić mleko");
});

Deno.test("todoParse: 'w środę' leaves no letters behind", () => {
  const r = parse("spotkanie w środę");
  assertEquals(r?.due_date, "2026-12-09");
  assertEquals(r?.title, "spotkanie");
});

Deno.test("todoParse: inflected weekday stems", () => {
  assertEquals(parse("zadzwoń w piątek")?.due_date, "2026-12-11");
  assertEquals(parse("pranie w sobotę")?.due_date, "2026-12-12");
  assertEquals(parse("pranie w sobotę")?.title, "pranie");
});

Deno.test("todoParse: words that only start like a weekday get no date", () => {
  assertEquals(parse("kupić sobie buty")?.due_date, null);
  assertEquals(parse("kupić sobie buty")?.title, "kupić sobie buty");
  assertEquals(parse("ponad limit karty")?.due_date, null);
  assertEquals(parse("karma dla ptaki")?.due_date, null);
});

Deno.test("todoParse: priorities with Polish letters and '!'", () => {
  assertEquals(parse("raport ważne")?.priority, "high");
  assertEquals(parse("raport ważne")?.title, "raport");
  assertEquals(parse("deploy !high")?.priority, "urgent");
  assertEquals(parse("faktura p2")?.priority, "high");
});

Deno.test("todoParse: tomorrow and time still work", () => {
  const r = parse("mleko jutro o 14");
  assertEquals(r?.due_date, "2026-12-09");
  assertEquals(r?.due_time, "14:00");
  assertEquals(r?.title, "mleko");
});

Deno.test("todoParse: conditional sentences go to the model", () => {
  assertEquals(parse("zadzwoń jeśli nie odpisze"), null);
  assertEquals(parse("zadzwoń później"), null);
});
