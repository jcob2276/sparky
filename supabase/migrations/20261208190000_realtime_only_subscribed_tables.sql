-- Realtime publikował vanguard_notes i vanguard_stream, choć żaden klient ich nie subskrybuje
-- (jedyne kanały postgres_changes to todo_items i vanguard_calendar; sprawdzone 2026-12-08).
-- Dodane ręcznie, bez migracji. vanguard_stream ma wiersze z embeddingami, więc każda zmiana
-- była dekodowana z WAL na darmo.
do $$
declare
  t text;
begin
  foreach t in array array['vanguard_notes', 'vanguard_stream'] loop
    if exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime drop table public.%I', t);
    end if;
  end loop;
end
$$;
