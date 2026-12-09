/** Parsed localStorage value, or null when missing, corrupt or storage is unavailable. */
export function readStoredJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw == null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}

/** Best-effort localStorage write; quota or private-mode failures are ignored. */
export function writeStoredJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable: callers keep the value in memory */
  }
}
