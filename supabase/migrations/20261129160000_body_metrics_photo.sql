-- Zdjęcie sylwetki przy okresowych pomiarach obwodów (prywatny bucket + ścieżka w body_metrics).
alter table public.body_metrics
  add column if not exists photo_path text;

insert into storage.buckets (id, name, public, file_size_limit)
values ('body-photos', 'body-photos', false, 15728640)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit;

do $$
begin
  if not exists (
    select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'Users read own body photos'
  ) then
    create policy "Users read own body photos"
      on storage.objects for select to authenticated
      using (bucket_id = 'body-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
  end if;

  if not exists (
    select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'Users upload own body photos'
  ) then
    create policy "Users upload own body photos"
      on storage.objects for insert to authenticated
      with check (bucket_id = 'body-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
  end if;

  if not exists (
    select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'Users update own body photos'
  ) then
    create policy "Users update own body photos"
      on storage.objects for update to authenticated
      using (bucket_id = 'body-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
  end if;

  if not exists (
    select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'Users delete own body photos'
  ) then
    create policy "Users delete own body photos"
      on storage.objects for delete to authenticated
      using (bucket_id = 'body-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
  end if;
end $$;
