-- Czas przed ekranem osobno na urządzenie (iPhone, Mac, Android), z listą aplikacji.
-- phone_usage_daily zostaje bez zmian: Android i dotychczasowe widoki piszą i czytają jak dotąd.
-- Grupy (praca, komunikacja…) liczy aplikacja z listy `apps`, więc podział można zmienić bez migracji.
CREATE TABLE public.device_usage_daily (
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  date date NOT NULL,
  device text NOT NULL CHECK (device IN ('iphone', 'mac', 'android')),
  total_minutes integer NOT NULL CHECK (total_minutes BETWEEN 0 AND 1500),
  late_night_minutes integer NOT NULL DEFAULT 0 CHECK (late_night_minutes BETWEEN 0 AND 1500),
  apps jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, date, device)
);

ALTER TABLE public.device_usage_daily ENABLE ROW LEVEL SECURITY;

CREATE POLICY device_usage_daily_owner ON public.device_usage_daily
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

REVOKE ALL ON public.device_usage_daily FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.device_usage_daily TO authenticated;
GRANT ALL ON public.device_usage_daily TO service_role;
