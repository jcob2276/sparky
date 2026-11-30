-- Liczenie ciężaru dla ćwiczenia: wpisujesz ciężar jednej strony (hantla, strona maszyny) i/lub doliczasz wagę bazową
-- (gryf, sanki maszyny). Zapis serii zostaje taki, jak wpisany; przeliczenie dzieje się przy tonażu i 1RM.
ALTER TABLE public.exercise_settings
  ADD COLUMN IF NOT EXISTS split_load boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS base_weight_kg numeric CHECK (base_weight_kg >= 0 AND base_weight_kg <= 300);
