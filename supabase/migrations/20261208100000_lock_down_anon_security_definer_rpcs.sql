-- Public repo hardening: two SECURITY DEFINER RPCs were executable by `anon`
-- (and `authenticated`) through PostgREST. Callers are server-side only:
--   enqueue_sparky_job      <- edge fn vanguard-telegram (service_role)
--   vanguard_inbox_watchdog <- pg_cron (postgres)
-- Anyone holding the publishable key could otherwise push arbitrary jobs into
-- pgmq.sparky_jobs (consumed by the VPS worker).

ALTER FUNCTION public.enqueue_sparky_job(text, jsonb) SET search_path = '';

REVOKE EXECUTE ON FUNCTION public.enqueue_sparky_job(text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.enqueue_sparky_job(text, jsonb) TO service_role;

REVOKE EXECUTE ON FUNCTION public.vanguard_inbox_watchdog() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.vanguard_inbox_watchdog() TO service_role;
