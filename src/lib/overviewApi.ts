import { supabase } from './supabase';

export async function fetchBedtimes(userId: string, since: string) {
  const { data, error } = await supabase
    .from('oura_daily_summary')
    .select('date, bedtime_timestamp')
    .eq('user_id', userId)
    .gte('date', since)
    .order('date');
  if (error) throw error;
  return (data ?? []).flatMap((row) => (row.bedtime_timestamp ? [{ date: row.date, bedtime: row.bedtime_timestamp }] : []));
}

export async function fetchPortfolioDays(userId: string, since: string) {
  const { data, error } = await supabase
    .from('finance_portfolio_daily')
    .select('as_of, total_pln')
    .eq('user_id', userId)
    .gte('as_of', since)
    .order('as_of');
  if (error) throw error;
  return (data ?? []).map((row) => ({ date: row.as_of, total: Number(row.total_pln) }));
}
