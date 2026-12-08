import { supabase } from '../supabase';
import type { Database } from '../database.types';

export type CloserCallRow = Database['public']['Tables']['closer_calls']['Row'];
/** Ponowna analiza AI zapisanej rozmowy aktualnym promptem (funkcja `closer-reanalyze`). */
export async function reanalyzeCloserCall(callId: string): Promise<{ ok: boolean; status: string | null }> {
  const { data, error } = await supabase.functions.invoke('closer-reanalyze', { body: { callId } });
  if (error) throw error;
  return data as { ok: boolean; status: string | null };
}
