/**
 * Zamyka to, czemu minął termin, a czego nikt nie zamknie ręcznie: propozycje Wyroczni bez odpowiedzi,
 * starty po dacie i suplementy po końcu kuracji. Zaakceptowane zalecenia ocenia recommendations.ts.
 */
import type { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2';

interface Proposal { id: string; created_at: string; evaluation_window_days: number }

const DAY_MS = 86_400_000;

/** Propozycje, których okno skończyło się przed dzisiejszym dniem. */
export function expiredProposals(rows: Proposal[], todayStr: string): string[] {
  return rows
    .filter((row) => new Date(new Date(row.created_at).getTime() + row.evaluation_window_days * DAY_MS).toISOString().slice(0, 10) < todayStr)
    .map((row) => row.id);
}

export async function closeExpired(supabase: SupabaseClient, userId: string, todayStr: string): Promise<void> {
  const { data, error } = await supabase
    .from('oracle_recommendations')
    .select('id, created_at, evaluation_window_days')
    .eq('user_id', userId).eq('status', 'pending').eq('decision_status', 'proposed');
  if (error) throw error;

  const ids = expiredProposals((data ?? []) as Proposal[], todayStr);
  for (let from = 0; from < ids.length; from += 100) {
    const { error: updateError } = await supabase
      .from('oracle_recommendations')
      .update({ status: 'evaluated', outcome: 'inconclusive', evaluated_at: new Date().toISOString() })
      .eq('user_id', userId).in('id', ids.slice(from, from + 100));
    if (updateError) throw updateError;
  }

  const results = await Promise.all([
    supabase.from('marathons').update({ status: 'completed' }).eq('user_id', userId).eq('status', 'upcoming').lt('date', todayStr),
    supabase.from('supplements').update({ active: false }).eq('user_id', userId).eq('active', true).lt('end_date', todayStr),
  ]);
  for (const result of results) if (result.error) throw result.error;
}
