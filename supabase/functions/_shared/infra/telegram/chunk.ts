const TG_LIMIT = 4000; // margines poniżej limitu Telegrama (4096)

/** Dzieli długą wiadomość na części, najchętniej na końcu linii. */
export function chunkText(text: string): string[] {
  if (text.length <= TG_LIMIT) return [text];
  const chunks: string[] = [];
  let remaining = text;
  while (remaining.length > TG_LIMIT) {
    let cutAt = remaining.lastIndexOf("\n", TG_LIMIT);
    if (cutAt < TG_LIMIT * 0.5) cutAt = TG_LIMIT; // brak dobrego końca linii
    chunks.push(remaining.slice(0, cutAt).trimEnd());
    remaining = remaining.slice(cutAt).trimStart();
  }
  if (remaining) chunks.push(remaining);
  return chunks;
}
