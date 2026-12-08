-- vanguard-sunday-cleanup (niedziela 05:00 UTC) nigdy się nie udał: funkcja ma search_path = '',
-- a woła similarity() bez schematu, więc pada na "function similarity(text, text) does not exist".
-- Samo dopisanie public.similarity byłoby szkodliwe: przy progu 0.85 jedyną parą na produkcji
-- (2026-12-08) są dwa różne okresy kondensacji ("Kondensacja: 2026-04-13 - …" i "… 2026-04-14 - …"),
-- które scalenie po nazwie skleiłoby w jedną encję. Scalanie encji robi już zapis
-- (canonicalize_vanguard_entity, entity_aliases), więc ta funkcja zostaje przy przejściach statusów.

CREATE OR REPLACE FUNCTION public.vanguard_graph_cleanup()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
    v_ambiguous_count integer;
BEGIN
    -- a. Fakty 'current' z pochodzeniem, starsze niż 30 dni → 'historical'
    UPDATE public.vanguard_entity_links
    SET temporal_status = 'historical'
    WHERE temporal_status = 'current'
      AND status = 'active'
      AND source_episode_id IS NOT NULL
      AND (
        last_seen < CURRENT_DATE - 30
        OR coalesce(valid_from, created_at, now()) < now() - interval '30 days'
      );

    -- b. 'unknown' starsze niż 60 dni → 'stale'
    UPDATE public.vanguard_entity_links
    SET temporal_status = 'stale'
    WHERE temporal_status = 'unknown'
      AND (
        last_seen < CURRENT_DATE - 60
        OR coalesce(valid_from, created_at, now()) < now() - interval '60 days'
      );

    -- c. Wycofane linki → 'historical'
    UPDATE public.vanguard_entity_links
    SET temporal_status = 'historical'
    WHERE status = 'deprecated'
      AND temporal_status NOT IN ('historical', 'stale');

    -- d. Aktywne hipotezy oznaczone jako hipotezy
    UPDATE public.vanguard_entity_links
    SET temporal_status = 'hypothesis'
    WHERE memory_type = 'hypothesis'
      AND status = 'active'
      AND temporal_status != 'hypothesis';

    -- Tygodniowy raport niejednoznacznych dopasowań encji
    SELECT count(*) INTO v_ambiguous_count
    FROM public.audit_events
    WHERE event_type = 'entity_fuzzy_ambiguous'
      AND created_at > now() - interval '7 days';

    IF v_ambiguous_count > 0 THEN
        INSERT INTO public.audit_events (event_type, severity, message, metadata)
        VALUES (
            'entity_resolution_weekly_report',
            'info',
            'Weekly Entity Resolution Report: ' || v_ambiguous_count || ' ambiguous fuzzy matches occurred in the last 7 days.',
            jsonb_build_object('ambiguous_count', v_ambiguous_count)
        );
    END IF;
END;
$function$;
