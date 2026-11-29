-- Mealie zostaje właścicielem przepisów. Kopia w Supabase nie jest potrzebna.
select cron.unschedule(jobid) from cron.job where jobname = 'sync-mealie-hourly';
drop table if exists public.mealie_recipes;
