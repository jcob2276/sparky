/**
 * @function vanguard-nightly
 * @trigger pg_cron `0 20 * * *` UTC (lub manualny HTTP POST / `?action=` z resolveUserScope)
 * @role Nightly Job Orchestrator: koordynuje wszystkie nocne agregacje, strain, korelacje, prognozy.
 * @reads daily_strain, oura_daily_summary, daily_nutrition, exercise_logs, behavior_log, vanguard_predictions, oracle_recommendations, vanguard_behavioral_patterns, pattern_events, workout_sessions, strava_activities_clean, vanguard_telegram_inbox
 * @writes vanguard_daily_aggregates, daily_strain, audit_events, world_state, vanguard_pipeline_runs, vanguard_predictions, oracle_recommendations, vanguard_behavioral_patterns, pattern_events, vanguard_entity_links, marathons, supplements
 * @calls —
 * @consumer Zaktualizowany stan świata i korelacje w aplikacji i Wyroczni
 * @status active
 */
import { resolveUserScope } from '../_shared/supabase.ts';
import { serveJson } from '../_shared/http.ts';
import { getWarsawDateString, shiftDateStr } from '../_shared/time.ts';
import { requireServiceRole } from '../_shared/auth.ts';
import { runSaveDailyAggregate } from '../_shared/nightly/aggregate.ts';
import { runComputeDailyStrain } from '../_shared/nightly/metrics_strain.ts';
import { runComputeIllnessSignal } from '../_shared/nightly/metrics_illness.ts';
import { runComputeRecoveryForecast } from '../_shared/nightly/metrics_recovery.ts';
import { runDetectPatterns } from '../_shared/nightly/patterns.ts';
import { runPatternOutcomes } from '../_shared/nightly/outcomes.ts';
import { runComputeCorrelations } from '../_shared/nightly/correlations.ts';
import { fetchWorldState, saveWorldState } from '../_shared/worldState.ts';
import { resolvePastPredictions, generateTomorrowPredictions } from '../_shared/nightly/predictions.ts';
import { resolveOracleRecommendations } from '../_shared/nightly/recommendations.ts';
import { closeExpired } from '../_shared/nightly/closeExpired.ts';
import { runRescoreWorkoutSessions, runRescoreWorkoutSessionsInternal } from '../_shared/nightly/rescore.ts';
import { runGraphInvariantCheck } from '../_shared/nightly/graphInvariants.ts';
import { embedMissingStreamRows } from '../_shared/nightly/streamEmbeddings.ts';
import { resolvePersonalTargets } from '../_shared/personalTargets.ts';

async function runLedgerStep(
  supabase: any,
  userId: string,
  runId: string,
  stepName: string,
  critical: boolean,
  stepFn: () => Promise<any>
) {
  const startedAt = new Date();
  console.log(`[vanguard-nightly] Executing step: ${stepName}...`);
  try {
    const result = await stepFn();
    const finishedAt = new Date();
    const durationMs = finishedAt.getTime() - startedAt.getTime();
    
    await supabase.from('vanguard_pipeline_runs').insert({
      user_id: userId,
      run_id: runId,
      step_name: stepName,
      status: 'ok',
      started_at: startedAt.toISOString(),
      finished_at: finishedAt.toISOString(),
      duration_ms: durationMs
    });
    return result;
  } catch (error: any) {
    const finishedAt = new Date();
    const durationMs = finishedAt.getTime() - startedAt.getTime();
    console.error(`[vanguard-nightly] Step ${stepName} failed:`, error);
    
    await supabase.from('vanguard_pipeline_runs').insert({
      user_id: userId,
      run_id: runId,
      step_name: stepName,
      status: 'error',
      error_message: error.message || String(error),
      started_at: startedAt.toISOString(),
      finished_at: finishedAt.toISOString(),
      duration_ms: durationMs
    });
    
    if (critical) {
      throw error;
    }
  }
}

Deno.serve(serveJson(async (req, ctx) => {
    const supabase = ctx.supabase;

    // Parse request body
    const body = await req.json().catch(() => ({}));
    const url = new URL(req.url);
    const action = url.searchParams.get("action") || body.action;

    if (action) {
      // Actions accept both service-role and user tokens
      const { userId: scopedUserId, isServiceRole } = await resolveUserScope(req, body.userId ?? null);
      if (!scopedUserId) throw new Error("Unauthorized: missing user_id");

      switch (action) {
        case 'compute-daily-strain':
          return await runComputeDailyStrain(
            supabase,
            scopedUserId,
            body.dateFrom ?? null,
            body.dateTo ?? null,
            body.days ?? 2,
            body.algoVersion ?? 1
          );
        case 'detect-patterns':
          return await runDetectPatterns(supabase, scopedUserId);
        case 'compute-correlations':
          return await runComputeCorrelations(supabase, scopedUserId, body.include_weak === true, body.window_days);
        case 'rescore-workout-sessions':
          return await runRescoreWorkoutSessions(supabase, scopedUserId, body.days ?? 3);
        default:
          throw new Error(`Unknown action: ${action}`);
      }
    }

    // Full pipeline requires service-role
    const authError = requireServiceRole(req);
    if (authError) return authError;

    console.log('[vanguard-nightly] Starting unified nightly pipeline...');

    const userId: string = body.userId;
    if (!userId) throw new Error('Missing userId in request body');

    const todayStr = body.date || getWarsawDateString();
    const yesterdayStr = shiftDateStr(todayStr, -1);

    const runId = crypto.randomUUID();

    // 1. Freshness Check
    console.log('[vanguard-nightly] Step 1: Freshness Check');
    const [{ data: ouraFresh }, { data: nutrFresh }] = await Promise.all([
      supabase.from('oura_daily_summary').select('date').eq('user_id', userId).order('date', { ascending: false }).limit(1).maybeSingle(),
      supabase.from('daily_nutrition').select('date').eq('user_id', userId).order('date', { ascending: false }).limit(1).maybeSingle(),
    ]);

    const ouraIsFresh = ouraFresh && (ouraFresh.date === todayStr || ouraFresh.date === yesterdayStr);
    const nutritionIsFresh = nutrFresh && (nutrFresh.date === todayStr || nutrFresh.date === yesterdayStr);
    
    const freshnessWarnings: string[] = [];
    if (!ouraIsFresh) freshnessWarnings.push('Oura sleep data is not fresh');
    if (!nutritionIsFresh) freshnessWarnings.push('Nutrition log is not fresh');

    // 1.5. Retry failed inbox items
    await runLedgerStep(supabase, userId, runId, 'retry-failed-inbox-items', false, async () => {
      const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
      const { data: failedItems } = await supabase
        .from('vanguard_telegram_inbox')
        .select('id, worker_type')
        // Głosówkę po trzech błędach watchdog oznacza 'timeout', żeby powiadomić.
        .or('status.eq.failed,and(status.eq.timeout,worker_type.eq.vps,attempts.gte.3)')
        .gte('created_at', threeDaysAgo);

      for (const { id, worker_type } of failedItems ?? []) {
        console.log(`[vanguard-nightly] Retrying inbox item ${id}`);
        // Jedna dodatkowa próba (claim dopuszcza attempts < 3); przebieg i status należą do workera.
        const { error: resetError } = await supabase
          .from('vanguard_telegram_inbox')
          .update({ status: 'pending', attempts: 2, updated_at: new Date().toISOString() })
          .eq('id', id)
          .in('status', ['failed', 'timeout']);
        if (resetError) throw resetError;
        // Głosówki transkrybuje wyłącznie VPS, więc wracają do jego kolejki.
        const { error } = worker_type === 'vps'
          ? await supabase.rpc('enqueue_sparky_job', {
            p_type: 'transcribe_telegram_voice', p_payload: { inbox_id: id },
          })
          : await supabase.functions.invoke('vanguard-telegram-worker', { body: { record: { id } } });
        if (error) console.error(`[vanguard-nightly] Retry failed for inbox item ${id}:`, error);
      }
    });

    // 2. save-daily-aggregate (today + finalize yesterday)
    await runLedgerStep(supabase, userId, runId, 'save-daily-aggregate', true, async () => {
      await runSaveDailyAggregate(supabase, userId, todayStr);
      await runSaveDailyAggregate(supabase, userId, yesterdayStr);
    });

    // 2.5 resolve past predictions
    await runLedgerStep(supabase, userId, runId, 'resolve-past-predictions', true, async () => {
      await resolvePastPredictions(supabase, userId, todayStr);
    });

    // 2.7 resolve oracle recommendations
    await runLedgerStep(supabase, userId, runId, 'resolve-oracle-recommendations', true, async () => {
      await resolveOracleRecommendations(supabase, userId, todayStr);
    });

    // 2.8 close what is past its date and nobody closes by hand
    await runLedgerStep(supabase, userId, runId, 'close-expired', true, async () => {
      await closeExpired(supabase, userId, todayStr);
    });

    // 2.9 rescore-workout-sessions (before daily strain calculation)
    await runLedgerStep(supabase, userId, runId, 'rescore-workout-sessions', true, async () => {
      await runRescoreWorkoutSessionsInternal(supabase, userId, 3);
    });

    // 3. compute metrics
    const dateFrom = body.dateFrom ?? null;
    const dateTo = body.dateTo ?? null;
    const days = body.days ?? 2;
    const algoVersion = body.algoVersion ?? 1;

    await runLedgerStep(supabase, userId, runId, 'compute-daily-strain', true, async () => {
      await runComputeDailyStrain(supabase, userId, dateFrom, dateTo, days, algoVersion);
    });
    await runLedgerStep(supabase, userId, runId, 'compute-illness-signal', true, async () => {
      await runComputeIllnessSignal(supabase, userId, dateFrom, dateTo, days, algoVersion);
    });
    await runLedgerStep(supabase, userId, runId, 'compute-recovery-forecast', true, async () => {
      const targets = await resolvePersonalTargets(supabase, userId);
      const sleepTarget = body.needSleepHours ?? targets.sleepTargetH;
      await runComputeRecoveryForecast(supabase, userId, body.plannedSleepHours ?? null, sleepTarget);
    });

    // 4. vanguard-detect-patterns
    await runLedgerStep(supabase, userId, runId, 'detect-patterns', true, async () => {
      await runDetectPatterns(supabase, userId);
    });

    // 5. pattern-outcomes
    await runLedgerStep(supabase, userId, runId, 'pattern-outcomes', true, async () => {
      await runPatternOutcomes(supabase, userId);
    });

    // 6. correlations
    await runLedgerStep(supabase, userId, runId, 'compute-correlations', true, async () => {
      await runComputeCorrelations(supabase, userId, body.include_weak === true);
    });

    // 7. Cache World State
    let ws: any;
    await runLedgerStep(supabase, userId, runId, 'cache-world-state', true, async () => {
      ws = await fetchWorldState(supabase, userId, todayStr);
      await saveWorldState(supabase, userId, todayStr, ws);
    });

    // 7.5 generate tomorrow predictions
    await runLedgerStep(supabase, userId, runId, 'generate-tomorrow-predictions', true, async () => {
      await generateTomorrowPredictions(supabase, userId, todayStr);
    });

    // 8. graph invariant check (non-critical, audit-only)
    await runLedgerStep(supabase, userId, runId, 'graph-invariants', false, async () => {
      const violations = await runGraphInvariantCheck(supabase, userId);
      if (violations.length > 0) {
        console.warn(`[vanguard-nightly] Graph invariant violations: ${violations.length}`);
      }
      return { violations: violations.length };
    });

    // 9. stream rows saved while embeddings failed (non-critical)
    await runLedgerStep(supabase, userId, runId, 'embed-missing-stream', false, () => embedMissingStreamRows(supabase, userId));

    console.log('[vanguard-nightly] Pipeline finished successfully.');
    return {
      success: true,
      run_id: runId,
      freshness: {
        oura_fresh: !!ouraIsFresh,
        nutrition_fresh: !!nutritionIsFresh,
        warnings: freshnessWarnings
      }
    };
}, { auth: 'none' }));
