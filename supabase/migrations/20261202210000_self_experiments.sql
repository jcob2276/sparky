-- Eksperymenty na sobie: np. 14 dni bez jedzenia po 21:00, ze sprawdzeniem wpływu na głęboki sen.
-- Przestrzeganie liczy się samo z dziennika jedzenia, a wynik z danych snu; tu trzymamy tylko definicję i okno czasu.
CREATE TABLE IF NOT EXISTS public.self_experiments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('late_meal')),
  start_date date NOT NULL,
  end_date date NOT NULL CHECK (end_date >= start_date),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'finished', 'abandoned')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_self_experiments_user_start ON public.self_experiments (user_id, start_date DESC);

ALTER TABLE public.self_experiments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner manages own experiments"
  ON public.self_experiments
  FOR ALL
  TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));
