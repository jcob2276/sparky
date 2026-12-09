/** Human-readable message for any thrown value; `fallback` replaces non-Error values. */
export const errorMessage = (err: unknown, fallback?: string): string =>
  err instanceof Error ? err.message : fallback ?? String(err);
