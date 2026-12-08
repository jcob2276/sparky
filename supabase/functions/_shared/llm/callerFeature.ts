/**
 * Nazwa funkcji edge, z której przyszło wywołanie LLM, odczytana ze stosu wywołań.
 * Służy jako domyślne `feature` w vanguard_llm_usage, gdy wywołujący go nie podał:
 * bez tego większość kosztów LLM była zapisywana bez przypisania.
 */
export function callerFeature(stack: string | undefined = new Error().stack): string | null {
  if (!stack) return null;
  for (const match of stack.matchAll(/\/functions\/([\w-]+)\//g)) {
    if (match[1] !== "_shared") return match[1];
  }
  return null;
}
