-- audit_events nie miał retencji: na 2026-12-08 ~10 tys. wierszy od czerwca, prawie połowa to powtarzane co noc
-- ostrzeżenia kontroli grafu. Czytelnicy patrzą tylko w świeże zdarzenia: ekran stanu systemu (ostatnie 50),
-- recap dzienny (7 dni), raport niejednoznacznych encji (7 dni). Trzymamy 180 dni, jak vanguard_raw_events.

CREATE OR REPLACE FUNCTION public.cleanup_old_logs()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
 SET statement_timeout TO '60s'
AS $function$
BEGIN
  DELETE FROM public.vanguard_llm_usage
  WHERE created_at < now() - interval '90 days';
  DELETE FROM public.vanguard_pipeline_runs
  WHERE started_at < now() - interval '90 days';
  DELETE FROM public.vanguard_oracle_runs
  WHERE created_at < now() - interval '90 days';
  DELETE FROM public.view_events
  WHERE created_at < now() - interval '90 days';
  DELETE FROM public.vanguard_raw_events
  WHERE ingested_at < now() - interval '180 days';
  DELETE FROM public.audit_events
  WHERE created_at < now() - interval '180 days';
  DELETE FROM cron.job_run_details
  WHERE end_time < now() - interval '7 days'
     OR (status = 'succeeded' AND end_time < now() - interval '3 days');
END;
$function$;
