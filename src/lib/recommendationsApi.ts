import { supabase } from './supabase';

export interface OracleRecommendation {
  id: string;
  user_id: string;
  oracle_run_id: string | null;
  recommendation_text: string;
  related_metric: string;
  success_threshold: number | null;
  evaluation_window_days: number;
  status: 'pending' | 'evaluated';
  outcome: 'success' | 'fail' | 'inconclusive' | 'no_data' | null;
  baseline_value: number | null;
  actual_value: number | null;
  created_at: string;
  evaluated_at: string | null;
  decision_status: 'proposed' | 'accepted' | 'rejected';
  decision_at: string | null;
  scheduled_for: string | null;
  user_note: string | null;
}

export async function fetchOracleRecommendations(userId: string): Promise<OracleRecommendation[]> {
  const { data, error } = await supabase
    .from('oracle_recommendations')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[recommendationsApi] fetchOracleRecommendations failed:', error.message);
    return [];
  }
  return data as OracleRecommendation[];
}

/** Odpowiedź na propozycję. Przyjętą oceni nocny job po swoim oknie; odrzucona od razu znika z otwartych. */
export async function decideRecommendation(id: string, decision: 'accepted' | 'rejected'): Promise<void> {
  const now = new Date().toISOString();
  const { error } = await supabase
    .from('oracle_recommendations')
    .update({
      decision_status: decision,
      decision_at: now,
      ...(decision === 'rejected' ? { status: 'evaluated', outcome: 'inconclusive', evaluated_at: now } : {}),
    })
    .eq('id', id);
  if (error) throw error;
}
