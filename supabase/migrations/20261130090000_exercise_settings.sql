-- Ustawienia konkretnego ćwiczenia: własna przerwa, przypięta notatka i zamienniki do szybkiej zamiany w treningu.
-- Klucz to znormalizowana nazwa (bez polskich znaków, małe litery), tak jak w dzienniku serii.
CREATE TABLE IF NOT EXISTS public.exercise_settings (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  exercise_key text NOT NULL CHECK (char_length(exercise_key) BETWEEN 1 AND 120),
  exercise_name text NOT NULL CHECK (char_length(exercise_name) BETWEEN 1 AND 120),
  rest_seconds integer CHECK (rest_seconds BETWEEN 15 AND 900),
  note text CHECK (char_length(note) <= 500),
  alternatives text[] NOT NULL DEFAULT '{}' CHECK (cardinality(alternatives) <= 8),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, exercise_key)
);

ALTER TABLE public.exercise_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner manages own exercise settings"
  ON public.exercise_settings
  FOR ALL
  TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));
