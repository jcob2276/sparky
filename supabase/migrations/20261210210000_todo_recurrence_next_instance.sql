-- Dwa błędy zadań cyklicznych:
-- 1. weekdays i biweekly nie miały kroku, więc następny termin wychodził NULL, check odrzucał wstawienie
--    i zadania nie dało się odhaczyć.
-- 2. UNIQUE (user_id, section_id, title) obejmował też zrobione i odpuszczone, więc w sekcji następne
--    wystąpienie kolidowało z właśnie zrobionym (błąd połykany) i nie powstawało. Z tego samego powodu
--    nie dało się dodać ponownie zadania, które było kiedyś zrobione.

-- Unikalność tylko wśród otwartych. Nazwa zostaje: aplikacja rozpoznaje po niej duplikat.
ALTER TABLE public.todo_items DROP CONSTRAINT todo_items_user_id_section_id_title_key;
CREATE UNIQUE INDEX todo_items_user_id_section_id_title_key
  ON public.todo_items (user_id, section_id, title) WHERE status = 'open';

CREATE FUNCTION public.todo_next_due(p_due date, p_recurrence text)
RETURNS date
LANGUAGE sql IMMUTABLE
SET search_path = ''
AS $$
  SELECT CASE p_recurrence
    WHEN 'daily' THEN p_due + 1
    -- piątek i weekend przeskakują na poniedziałek
    WHEN 'weekdays' THEN p_due + CASE extract(isodow FROM p_due)::int WHEN 5 THEN 3 WHEN 6 THEN 2 ELSE 1 END
    WHEN 'weekly' THEN p_due + 7
    WHEN 'biweekly' THEN p_due + 14
    WHEN 'monthly' THEN (p_due + interval '1 month')::date
  END
$$;

CREATE OR REPLACE FUNCTION public.create_next_recurring_todo()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  next_due date;
  shift interval;
  today date := (now() AT TIME ZONE 'Europe/Warsaw')::date;
  steps int := 1;
BEGIN
  IF OLD.status = 'done' OR NEW.status <> 'done' OR NEW.recurrence IS NULL OR NEW.due_date IS NULL THEN
    RETURN NEW;
  END IF;

  next_due := public.todo_next_due(NEW.due_date, NEW.recurrence);
  -- mocno zaległe: następne wystąpienie to najbliższe z harmonogramu po dzisiaj, nie kolejne zaległe
  WHILE next_due <= today LOOP
    steps := steps + 1;
    next_due := CASE WHEN NEW.recurrence = 'monthly'
      -- miesiące liczone od pierwotnego terminu, żeby 31. nie zjechał na stałe na 28.
      THEN (NEW.due_date + make_interval(months => steps))::date
      ELSE public.todo_next_due(next_due, NEW.recurrence) END;
  END LOOP;
  shift := make_interval(days => next_due - NEW.due_date);

  BEGIN
    INSERT INTO public.todo_items (
      user_id, section_id, project_id, title, notes, priority, tags, due_date,
      recurrence, duration_minutes, scheduled_time, reminder_at, is_important,
      parent_task_id, category, sort_order, recurrence_origin_id
    ) VALUES (
      NEW.user_id, NEW.section_id, NEW.project_id, NEW.title, NEW.notes, NEW.priority,
      NEW.tags, next_due, NEW.recurrence, NEW.duration_minutes,
      -- przesunięcie liczone na czasie warszawskim, żeby zmiana czasu nie ruszała godziny
      ((NEW.scheduled_time AT TIME ZONE 'Europe/Warsaw') + shift) AT TIME ZONE 'Europe/Warsaw',
      ((NEW.reminder_at AT TIME ZONE 'Europe/Warsaw') + shift) AT TIME ZONE 'Europe/Warsaw',
      NEW.is_important, NEW.parent_task_id, NEW.category, NEW.sort_order,
      COALESCE(NEW.recurrence_origin_id, NEW.id)
    );
  EXCEPTION WHEN unique_violation THEN
    NULL; -- następne wystąpienie albo otwarte zadanie o tym tytule już jest
  END;

  RETURN NEW;
END;
$$;

-- Cofnięcie odhaczenia usuwa nietknięte następne wystąpienie; inaczej zostawałby duplikat,
-- a w sekcji cofnięcie odbijałoby się o unikalność tytułu.
CREATE FUNCTION public.drop_untouched_next_todo()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  DELETE FROM public.todo_items
  WHERE user_id = NEW.user_id
    AND id <> NEW.id
    AND recurrence_origin_id = COALESCE(NEW.recurrence_origin_id, NEW.id)
    AND due_date > OLD.due_date
    AND status = 'open'
    AND updated_at = created_at;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.drop_untouched_next_todo() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER todo_items_drop_next_on_reopen
BEFORE UPDATE OF status ON public.todo_items
FOR EACH ROW
WHEN (OLD.status = 'done' AND NEW.status = 'open' AND OLD.recurrence IS NOT NULL AND OLD.due_date IS NOT NULL)
EXECUTE FUNCTION public.drop_untouched_next_todo();
