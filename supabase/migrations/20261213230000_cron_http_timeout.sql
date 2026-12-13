-- Wywołania z pg_cron szły z domyślnym limitem 5 s z pg_net. Sporadycznie samo
-- rozwiązywanie nazwy (DNS) trwa dłużej i żądanie w ogóle nie wychodzi.
-- Dla zadania raz dziennie to pominięty dzień. Dajemy 30 s wszystkim
-- zadaniom HTTP, które nie mają własnego limitu. Idempotentne.
do $$
declare
  job record;
begin
  if to_regclass('cron.job') is null then
    return;
  end if;

  for job in
    select jobid, command
    from cron.job
    where command ~* 'net\.http_post\s*\(\s*url\s*:='
      and command !~* 'timeout_milliseconds'
  loop
    perform cron.alter_job(
      job.jobid,
      command := regexp_replace(
        job.command,
        'net\.http_post\s*\(',
        'net.http_post(timeout_milliseconds := 30000, ',
        'gi'
      )
    );
  end loop;
end
$$;
