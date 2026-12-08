import { assertEquals } from "https://deno.land/std@0.208.0/assert/mod.ts";
import { containsDsmlToolMarkup, stripDsmlMarkup } from "./dsmlSqlExtract.ts";

const WORKOUT_DSML = `< | | DSML | | tool_calls >
< | | DSML | | invoke >
< | | DSML | | parameter >
SELECT ws.id, ws.date FROM workout_sessions ws WHERE ws.date = '2026-08-31'
< | | DSML | | /parameter >
< | | DSML | | /invoke >
< | | DSML | | /tool_calls >`;

Deno.test("containsDsmlToolMarkup — wykrywa tagi DSML", () => {
  assertEquals(containsDsmlToolMarkup(WORKOUT_DSML), true);
  assertEquals(containsDsmlToolMarkup("zwykła odpowiedź"), false);
});

Deno.test("stripDsmlMarkup — usuwa tagi z wycieku", () => {
  const stripped = stripDsmlMarkup(WORKOUT_DSML);
  assertEquals(stripped.includes("DSML"), false);
  assertEquals(stripped.includes("SELECT ws.id"), true);
});
