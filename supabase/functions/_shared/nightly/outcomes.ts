import type { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { getWarsawDateString } from '../time.ts';

/**
 * Weryfikacja wzorców po fakcie. Każdy wzorzec w `vanguard_behavioral_patterns` jest negatywny
 * (bloker, wczesne ostrzeżenie, rozbieżność narracji z biometrią), więc "sprawdził się", gdy
 * metryka w 9 dniach po wystąpieniu była gorsza od bazowej średniej użytkownika.
 *
 * Wynik trafia do `metadata.outcome` i do `vanguard_predictions` (Brier w przeglądzie tygodnia).
 * `confidence` i `evidence_text` należą do detektora i zostają nietknięte.
 */

const WINDOW_DAYS = 9;
const BASELINE_DAYS = 120;

const METRIC_COLUMNS = new Set([
  'sleep_hours', 'readiness_score', 'execution_score', 'identity_score', 'screen_time_min',
  'dopamine_load_index', 'fragmentation_index', 'hrv_avg', 'rhr_avg', 'temp_deviation',
]);
const METRIC_ALIASES: Record<string, string> = {
  sleep_h: 'sleep_hours',
  readiness: 'readiness_score',
  hrv: 'hrv_avg',
  rhr: 'rhr_avg',
};
/** Metryki, w których mniej znaczy lepiej. `temp_deviation` liczymy jako odchylenie od zera. */
const LOWER_IS_BETTER = new Set([
  'screen_time_min', 'dopamine_load_index', 'fragmentation_index', 'rhr_avg', 'temp_deviation',
]);

export function outcomeMetricColumn(metric: string | null | undefined): string {
  const key = metric?.trim() ?? '';
  const column = METRIC_ALIASES[key] ?? key;
  return METRIC_COLUMNS.has(column) ? column : 'execution_score';
}

function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const mean = (values: number[]): number | null =>
  values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;

export type OutcomeWindow = {
  occurredOn: string;
  endDate: string;
  resolved: boolean;
  windowAvg: number | null;
  /** true = metryka po wystąpieniu gorsza od bazowej, czyli wzorzec się sprawdził. */
  held: boolean | null;
};

export function scorePatternWindows(
  eventDates: readonly string[],
  facts: ReadonlyArray<{ date: string; value: number | null }>,
  metric: string,
  today: string,
): { baseline: number | null; windows: OutcomeWindow[] } {
  const norm = (v: number) => (metric === 'temp_deviation' ? Math.abs(v) : v);
  const values = facts
    .filter((f): f is { date: string; value: number } => f.value != null && Number.isFinite(f.value))
    .map((f) => ({ date: f.date, value: norm(f.value) }));
  const baseline = mean(values.map((f) => f.value));
  const lowerIsBetter = LOWER_IS_BETTER.has(metric);

  const windows = [...new Set(eventDates)].sort().map((occurredOn) => {
    const endDate = addDays(occurredOn, WINDOW_DAYS);
    const windowAvg = mean(values.filter((f) => f.date >= occurredOn && f.date <= endDate).map((f) => f.value));
    const held = windowAvg == null || baseline == null
      ? null
      : lowerIsBetter ? windowAvg > baseline : windowAvg < baseline;
    return { occurredOn, endDate, resolved: endDate < today, windowAvg, held };
  });
  return { baseline, windows };
}

const fmt = (metric: string, v: number | null): string => {
  if (v == null) return '—';
  if (metric === 'execution_score' || metric === 'identity_score') return `${Math.round(v * 100)}%`;
  if (metric === 'sleep_hours') return `${v.toFixed(1)} h`;
  return Number.isInteger(v) ? String(v) : v.toFixed(2);
};

export const runPatternOutcomes = async (
  supabase: SupabaseClient,
  userId: string,
): Promise<void> => {
  console.log('[pattern-outcomes] Starting windowed join analysis');
  const { data: patterns, error: patternsError } = await supabase
    .from('vanguard_behavioral_patterns')
    .select('id, status, signature, confidence, outcome_metric, metadata')
    .eq('user_id', userId)
    .neq('status', 'user_rejected');
  if (patternsError) throw patternsError;
  if (!patterns?.length) return;

  const { data: events, error: eventsError } = await supabase
    .from('pattern_events')
    .select('pattern_id, occurred_on')
    .in('pattern_id', patterns.map((p) => p.id));
  if (eventsError) throw eventsError;
  const datesByPattern = new Map<string, string[]>();
  for (const ev of events ?? []) {
    datesByPattern.set(ev.pattern_id, [...(datesByPattern.get(ev.pattern_id) ?? []), ev.occurred_on]);
  }
  if (!datesByPattern.size) return;

  const today = getWarsawDateString();
  const earliestEvent = [...datesByPattern.values()].flat().sort()[0];
  const from = [earliestEvent, addDays(today, -BASELINE_DAYS)].sort()[0];
  const metrics = [...new Set(patterns.map((p) => outcomeMetricColumn(p.outcome_metric)))];
  const { data: facts, error: factsError } = await supabase
    .from('vanguard_daily_aggregates')
    .select(['date', ...metrics].join(', '))
    .eq('user_id', userId)
    .gte('date', from)
    .lte('date', today);
  if (factsError) throw factsError;
  const rows = (facts ?? []) as unknown as Array<Record<string, unknown> & { date: string }>;

  for (const pattern of patterns) {
    const dates = datesByPattern.get(pattern.id);
    if (!dates?.length) continue;
    const metric = outcomeMetricColumn(pattern.outcome_metric);
    const { baseline, windows } = scorePatternWindows(
      dates,
      rows.map((r) => ({ date: r.date, value: typeof r[metric] === 'number' ? (r[metric] as number) : null })),
      metric,
      today,
    );

    const predicted = pattern.confidence ?? 0.65;
    const resolved = windows.filter((w) => w.resolved && w.held != null);
    if (resolved.length) {
      const { error: predictionError } = await supabase.from('vanguard_predictions').upsert(
        resolved.map((w) => {
          const actual = w.held ? 1 : 0;
          return {
            user_id: userId,
            prediction_date: w.endDate,
            prediction_type: 'pattern',
            metric: pattern.signature,
            predicted_value: predicted,
            actual_value: actual,
            error_value: (predicted - actual) ** 2,
            status: 'resolved',
            updated_at: new Date().toISOString(),
          };
        }),
        { onConflict: 'user_id,prediction_date,prediction_type,metric' },
      );
      if (predictionError) throw predictionError;
    }

    const scored = windows.filter((w) => w.held != null);
    const heldCount = scored.filter((w) => w.held).length;
    const windowMean = mean(scored.map((w) => w.windowAvg as number));
    const summary = scored.length
      ? `W ${heldCount}/${scored.length} oknach ${WINDOW_DAYS}-dniowych po wystąpieniu ${metric} był gorszy niż zwykle (okna: ${fmt(metric, windowMean)}, bazowo: ${fmt(metric, baseline)}).`
      : `Brak danych ${metric} w oknach po wystąpieniu.`;
    const metadata = (pattern.metadata && typeof pattern.metadata === 'object' && !Array.isArray(pattern.metadata))
      ? pattern.metadata as Record<string, unknown>
      : {};

    const { error: patternUpdateError } = await supabase
      .from('vanguard_behavioral_patterns')
      .update({
        metadata: {
          ...metadata,
          outcome: {
            metric,
            window_days: WINDOW_DAYS,
            windows: scored.length,
            held: heldCount,
            hit_rate: scored.length ? Number((heldCount / scored.length).toFixed(2)) : null,
            baseline,
            window_avg: windowMean,
            summary,
            evaluated_on: today,
          },
        },
      })
      .eq('id', pattern.id);
    if (patternUpdateError) throw patternUpdateError;

    console.log(`[pattern-outcomes] ${pattern.signature}: ${summary}`);
  }
};
