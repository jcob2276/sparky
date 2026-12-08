import { assertEquals, assertRejects } from "https://deno.land/std@0.208.0/assert/mod.ts";
import { embedMissingStreamRows } from "./streamEmbeddings.ts";

function mockDb(rows: Array<{ id: string; content: string | null }>) {
  const updates: Array<{ id: string; embedding: unknown }> = [];
  const db = {
    from: () => {
      let pending: unknown = null;
      const q: any = {
        select: () => q, eq: (col: string, val: string) => {
          if (pending && col === "id") updates.push({ id: val, embedding: pending });
          return q;
        },
        is: () => q, not: () => q, order: () => q,
        limit: () => Promise.resolve({ data: rows, error: null }),
        update: (v: { embedding: unknown }) => { pending = v.embedding; return q; },
        then: (res: (v: unknown) => void) => res({ error: null }),
      };
      return q;
    },
  };
  return { db, updates };
}

Deno.test("embedMissingStreamRows writes one vector per row with text", async () => {
  const { db, updates } = mockDb([{ id: "a", content: "jeden" }, { id: "b", content: "  " }, { id: "c", content: "dwa" }]);
  const res = await embedMissingStreamRows(db, "u", (texts) => Promise.resolve(texts.map((_, i) => [i])));
  assertEquals(res, { embedded: 2, missing: 2 });
  assertEquals(updates, [{ id: "a", embedding: [0] }, { id: "c", embedding: [1] }]);
});

Deno.test("embedMissingStreamRows does nothing when every row has an embedding", async () => {
  const { db, updates } = mockDb([]);
  const res = await embedMissingStreamRows(db, "u", () => Promise.reject(new Error("should not call")));
  assertEquals(res, { embedded: 0, missing: 0 });
  assertEquals(updates.length, 0);
});

Deno.test("embedMissingStreamRows throws when the embedding call fails", async () => {
  const { db } = mockDb([{ id: "a", content: "jeden" }]);
  await assertRejects(() => embedMissingStreamRows(db, "u", () => Promise.resolve(null)), Error, "Embedding failed");
});
