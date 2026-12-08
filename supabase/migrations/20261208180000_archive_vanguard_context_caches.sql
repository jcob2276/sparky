-- vanguard_context_caches trzymał uchwyty Gemini CachedContent. Po usunięciu tego cache'u (PR #89)
-- tabela nie ma czytelnika ani pisarza: brak kodu, funkcji, widoku, FK; cron build-context-cache-daily
-- tylko kolejkuje budowę dossier do vanguard_dossiers. Na 2026-12-08 tabela jest pusta.
-- Odwracalne: ALTER TABLE graveyard.vanguard_context_caches SET SCHEMA public.
CREATE SCHEMA IF NOT EXISTS graveyard;
ALTER TABLE IF EXISTS public.vanguard_context_caches SET SCHEMA graveyard;
