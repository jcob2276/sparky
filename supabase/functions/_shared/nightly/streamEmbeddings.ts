/**
 * streamEmbeddings.ts — nightly catch-up for stream rows saved without an embedding.
 *
 * Capture and Telegram embed on write, but when Gemini fails (expired key, outage) the row
 * is saved without a vector and nothing retried it. One batch per night, newest first.
 */
import { getEmbedding } from "../openai.ts";

const BATCH = 50;

type Embed = (texts: string[]) => Promise<number[][] | null>;

const defaultEmbed: Embed = async (texts) => {
  const vectors = await getEmbedding(texts, "");
  return Array.isArray(vectors) && Array.isArray(vectors[0]) ? vectors as number[][] : null;
};

export async function embedMissingStreamRows(
  supabase: any,
  userId: string,
  embed: Embed = defaultEmbed,
): Promise<{ embedded: number; missing: number }> {
  const { data: rows, error } = await supabase
    .from("vanguard_stream")
    .select("id, content")
    .eq("user_id", userId)
    .is("embedding", null)
    .not("content", "is", null)
    .order("created_at", { ascending: false })
    .limit(BATCH);
  if (error) throw error;

  const todo = (rows ?? []).filter((r: { content: string | null }) => r.content?.trim());
  if (todo.length === 0) return { embedded: 0, missing: 0 };

  const vectors = await embed(todo.map((r: { content: string }) => r.content));
  if (!vectors || vectors.length !== todo.length) {
    throw new Error(`Embedding failed for ${todo.length} stream rows`);
  }

  let embedded = 0;
  for (let i = 0; i < todo.length; i++) {
    const { error: updateError } = await supabase
      .from("vanguard_stream")
      .update({ embedding: vectors[i] })
      .eq("id", todo[i].id)
      .is("embedding", null);
    if (updateError) throw updateError;
    embedded++;
  }
  return { embedded, missing: todo.length };
}
