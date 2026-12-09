/** Human-readable message for any thrown value. */
export const errorMessage = (err: unknown): string => (err instanceof Error ? err.message : String(err));
