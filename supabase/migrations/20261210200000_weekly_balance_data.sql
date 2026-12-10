-- Dane dla bilansu tygodnia: historia przełożeń zadań i sfera życia wydarzeń z kalendarza.

-- 1. Przełożenia. Przy zmianie terminu stary dotąd znikał. Liczymy od wdrożenia, historii nie ma.
CREATE TABLE public.todo_reschedules (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  todo_id uuid NOT NULL REFERENCES public.todo_items(id) ON DELETE CASCADE,
  old_due_date date NOT NULL,
  new_due_date date,
  changed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX todo_reschedules_user_changed_idx ON public.todo_reschedules (user_id, changed_at);
CREATE INDEX todo_reschedules_todo_idx ON public.todo_reschedules (todo_id);

ALTER TABLE public.todo_reschedules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own reschedules" ON public.todo_reschedules
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
REVOKE ALL ON public.todo_reschedules FROM anon, authenticated;
GRANT SELECT ON public.todo_reschedules TO authenticated;

-- Zapisuje wyłącznie trigger, dlatego SECURITY DEFINER.
CREATE FUNCTION public.log_todo_reschedule()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.todo_reschedules (user_id, todo_id, old_due_date, new_due_date)
  VALUES (NEW.user_id, NEW.id, OLD.due_date, NEW.due_date);
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.log_todo_reschedule() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER todo_items_log_reschedule
AFTER UPDATE OF due_date ON public.todo_items
FOR EACH ROW
WHEN (OLD.due_date IS NOT NULL AND NEW.due_date IS DISTINCT FROM OLD.due_date)
EXECUTE FUNCTION public.log_todo_reschedule();

-- 2. Sfery. Nie przepisujemy vanguard_calendar.category: sync z Google usuwa nieaktualne wydarzenia
--    tylko w kategorii google_sync, więc po zmianie kategorii skasowane spotkania zostawałyby w kalendarzu.
--    Reguła po fragmencie tytułu przeżywa każdy sync.
CREATE TABLE public.calendar_sphere_rules (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  pattern text NOT NULL CHECK (length(btrim(pattern)) >= 3),
  sphere text NOT NULL CHECK (sphere IN ('praca','cialo_trening','duch_refleksja','finanse','relacje_rodzina','odpoczynek_regeneracja')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, pattern)
);

ALTER TABLE public.calendar_sphere_rules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own sphere rules" ON public.calendar_sphere_rules
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);
REVOKE ALL ON public.calendar_sphere_rules FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.calendar_sphere_rules TO authenticated;

-- Ręcznie ustawiona sfera wygrywa; potem najdłuższy pasujący wzorzec; NULL = nieprzypisane.
CREATE VIEW public.vanguard_calendar_spheres
WITH (security_invoker = true) AS
SELECT
  c.id, c.user_id, c.event_id, c.summary, c.start_time, c.end_time, c.is_all_day,
  CASE
    WHEN c.category IN ('praca','cialo_trening','duch_refleksja','finanse','relacje_rodzina','odpoczynek_regeneracja')
      THEN c.category
    ELSE (
      SELECT r.sphere
      FROM public.calendar_sphere_rules r
      WHERE r.user_id = c.user_id AND strpos(lower(c.summary), lower(r.pattern)) > 0
      ORDER BY length(r.pattern) DESC, r.id
      LIMIT 1
    )
  END AS sphere
FROM public.vanguard_calendar c;
REVOKE ALL ON public.vanguard_calendar_spheres FROM anon;
GRANT SELECT ON public.vanguard_calendar_spheres TO authenticated;

-- Startowe reguły z ogólnych słów; resztę dopisuje właściciel.
INSERT INTO public.calendar_sphere_rules (user_id, pattern, sphere)
SELECT u.user_id, s.pattern, s.sphere
FROM (SELECT DISTINCT user_id FROM public.vanguard_calendar) u
JOIN auth.users a ON a.id = u.user_id
CROSS JOIN (VALUES
  ('trening', 'cialo_trening'),
  ('siłownia', 'cialo_trening'),
  ('sauna', 'cialo_trening'),
  ('medytacja', 'duch_refleksja'),
  ('finans', 'finanse'),
  ('status zespołu', 'praca')
) AS s(pattern, sphere)
ON CONFLICT (user_id, pattern) DO NOTHING;
