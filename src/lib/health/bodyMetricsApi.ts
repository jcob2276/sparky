import { supabase } from '../supabase';
import { getTodayWarsaw } from '../date';
import type { TablesInsert } from '../database.types';

export async function logWeightMetric(userId: string, weightKg: number, date?: string): Promise<void> {
  const targetDate = date || getTodayWarsaw();
  const { error } = await supabase
    .from('body_metrics')
    .upsert(
      {
        user_id: userId,
        date: targetDate,
        weight: weightKg,
      } as TablesInsert<'body_metrics'>,
      { onConflict: 'user_id,date' }
    );
  if (error) throw error;
}

export async function upsertBodyMetrics(payload: TablesInsert<'body_metrics'>): Promise<void> {
  const { error } = await supabase
    .from('body_metrics')
    .upsert(payload, { onConflict: 'user_id,date' });
  if (error) throw error;
}

/** Ostatnia zapisana waga (kg) albo null; do liczenia np. białka na kilogram. */
export async function fetchLatestWeightKg(userId: string): Promise<number | null> {
  const { data, error } = await supabase
    .from('body_metrics')
    .select('weight')
    .eq('user_id', userId)
    .not('weight', 'is', null)
    .order('date', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  const weight = Number(data?.weight);
  return Number.isFinite(weight) && weight > 0 ? weight : null;
}
