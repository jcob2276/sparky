-- Kopia przepisów z Mealie na VPS. Właściciel to Mealie; jedyny zapis robi worker (sync_mealie).
create table public.mealie_recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mealie_id text not null,
  name text not null,
  name_key text not null,
  prep_minutes integer,
  steps jsonb not null default '[]'::jsonb,
  image_path text,
  synced_at timestamptz not null default now(),
  unique (user_id, mealie_id),
  constraint mealie_recipes_prep_minutes_chk check (prep_minutes is null or prep_minutes between 1 and 240),
  constraint mealie_recipes_steps_chk check (jsonb_typeof(steps) = 'array'),
  constraint mealie_recipes_image_path_chk check (
    image_path is null or image_path = user_id::text || '/mealie/' || mealie_id || '.webp'
  )
);

comment on table public.mealie_recipes is 'Kopia przepisów Mealie (zdjęcie, czas, kroki). Zapis: worker VPS sync_mealie.';

create index mealie_recipes_user_name_key_idx on public.mealie_recipes (user_id, name_key);

alter table public.mealie_recipes enable row level security;

revoke all on table public.mealie_recipes from anon, authenticated;
grant select on public.mealie_recipes to authenticated;
grant select, insert, update, delete on public.mealie_recipes to sparky_worker;

create policy mealie_recipes_owner_read on public.mealie_recipes
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy mealie_recipes_worker_write on public.mealie_recipes
  for all to sparky_worker
  using (true)
  with check (true);

select cron.schedule('sync-mealie-hourly', '20 * * * *',
  $$select pgmq.send('sparky_jobs', '{"type":"sync_mealie","payload":{}}'::jsonb)$$);
