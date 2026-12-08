/**
 * Wybór wiersza Oury dla stanu świata. Wartości dnia pochodzą wyłącznie z dokładnej daty;
 * najnowszy wcześniejszy pomiar jest podawany osobno, z własną datą, i nigdy nie udaje stanu wskazanego dnia.
 */
export interface OuraDayRow {
  date: string;
  total_sleep_hours?: number | null;
  hrv_avg?: number | null;
  readiness_score?: number | null;
}

export interface LastAvailableBiometrics {
  date: string;
  sleep_hours: number | null;
  hrv_avg: number | null;
  readiness_score: number | null;
}

export function pickOuraRows<T extends { date: string }>(
  rows: T[] | null | undefined,
  date: string,
): { exact: T | null; latest: T | null } {
  const upToDate = (rows ?? []).filter((row) => row.date <= date).sort((a, b) => b.date.localeCompare(a.date));
  return { exact: upToDate.find((row) => row.date === date) ?? null, latest: upToDate[0] ?? null };
}

/** Wcześniejszy pomiar jako jawny fallback; null, gdy dzień ma własny pomiar albo nie ma wcześniejszego. */
export function lastAvailableBiometrics(
  exact: OuraDayRow | null,
  latest: OuraDayRow | null,
): LastAvailableBiometrics | null {
  if (exact || !latest) return null;
  return {
    date: latest.date,
    sleep_hours: latest.total_sleep_hours ?? null,
    hrv_avg: latest.hrv_avg ?? null,
    readiness_score: latest.readiness_score ?? null,
  };
}

const HISTORY_DAYS = 14;

export interface OuraHistoryDay {
  date: string;
  readiness_score: number | null;
  sleep_score: number | null;
  sleep_hours: number | null;
  hrv_avg: number | null;
  rhr_avg: number | null;
  steps: number | null;
  bedtime: string | null;
}

type OuraHistoryRow = OuraDayRow & {
  sleep_score?: number | null;
  rhr_avg?: number | null;
  steps?: number | null;
  bedtime_timestamp?: string | null;
};

/**
 * Trend for Oracle and MCP: the last 14 days with the values answers use. The full rows (ids, timestamps,
 * 25 columns × 30 days) went into every Oracle prompt and cost about ten thousand tokens per question.
 */
export function compactOuraHistory(rows: OuraHistoryRow[] | null | undefined, date: string): OuraHistoryDay[] {
  return (rows ?? [])
    .filter((row) => row.date <= date)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, HISTORY_DAYS)
    .map((row) => ({
      date: row.date,
      readiness_score: row.readiness_score ?? null,
      sleep_score: row.sleep_score ?? null,
      sleep_hours: row.total_sleep_hours ?? null,
      hrv_avg: row.hrv_avg ?? null,
      rhr_avg: row.rhr_avg ?? null,
      steps: row.steps ?? null,
      bedtime: row.bedtime_timestamp ?? null,
    }));
}
