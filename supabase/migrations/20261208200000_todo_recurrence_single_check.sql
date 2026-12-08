-- Baseline zostawił stary CHECK todo_items_recurrence_check (daily/weekly/monthly) obok todo_items_recurrence_format,
-- który 2026-07-18 dodał weekdays i biweekly. Oba obowiązują naraz, więc opcje „W dni robocze” i „Co 2 tygodnie”
-- z edytora zadań zawsze odpadały z błędem 23514. Zostaje tylko nowszy constraint.

ALTER TABLE public.todo_items DROP CONSTRAINT IF EXISTS todo_items_recurrence_check;
