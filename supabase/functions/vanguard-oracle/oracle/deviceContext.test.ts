import { assertEquals, assertStringIncludes } from "https://deno.land/std@0.208.0/assert/mod.ts";
import { fetchProjectsAndGoalsContext } from "./deviceContext.ts";

function fakeDb(tables: Record<string, unknown>, selects: Record<string, string>) {
  return {
    from(table: string) {
      const chain = {
        select(cols: string) {
          selects[table] = cols;
          return chain;
        },
        eq: () => chain,
        limit: () => Promise.resolve({ data: tables[table] ?? [], error: null }),
        maybeSingle: () => Promise.resolve({ data: tables[table] ?? null, error: null }),
      };
      return chain;
    },
  };
}

Deno.test("projects and goals context reads the current sprint row", async () => {
  const selects: Record<string, string> = {};
  const db = fakeDb({
    projects: [{ name: "Sparky", goal: "MCP", deadline: null }],
    sprint_goals: { goal_text: "Domknąć MCP", goal_cialo: "3x trening", goal_duch: null, goal_konto: "" },
  }, selects);
  const text = await fetchProjectsAndGoalsContext(db, "u1");
  assertEquals(selects.sprint_goals, "goal_text, goal_cialo, goal_duch, goal_konto");
  assertStringIncludes(text, "(Sprint): Domknąć MCP");
  assertStringIncludes(text, "(Ciało): 3x trening");
  assertEquals(text.includes("Duch"), false);
  assertEquals(text.includes("Konto"), false);
});
