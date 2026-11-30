import { supabase } from '../supabase';

export interface RecordedCallsSummary {
  count: number;
  totalSeconds: number;
  /** Średnia ocena AI rozmów, które ją mają (0–10); null, gdy żadna nie ma. */
  avgScore: number | null;
}

/** Rozmowy nagrane przez Fathom w danym dniu: liczba, łączny czas i średnia ocena. */
export async function fetchRecordedCallsSummary(userId: string, date: string): Promise<RecordedCallsSummary> {
  const { data, error } = await supabase
    .from('closer_calls')
    .select('duration_seconds, ai_score')
    .eq('user_id', userId)
    .eq('call_date', date);
  if (error) throw error;
  return summarizeRecordedCalls(data ?? []);
}

export function summarizeRecordedCalls(rows: Array<{ duration_seconds: number | null; ai_score: number | null }>): RecordedCallsSummary {
  const scored = rows.map((row) => row.ai_score).filter((score): score is number => score != null);
  return {
    count: rows.length,
    totalSeconds: rows.reduce((sum, row) => sum + (row.duration_seconds ?? 0), 0),
    avgScore: scored.length ? Math.round((scored.reduce((a, b) => a + b, 0) / scored.length) * 10) / 10 : null,
  };
}
