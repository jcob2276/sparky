-- Wznawialny przebieg wiadomosci z Telegrama: jeden rekord na update_id, lease i ponowienia.
-- Kolejnosc wdrozenia: ta migracja -> vanguard-telegram, vanguard-telegram-worker, vanguard-nightly -> sparky-worker.py.
-- Przed zastosowaniem sprawdz duplikaty (indeks unikalny inaczej nie powstanie):
--   select payload->>'update_id', count(*) from public.vanguard_telegram_inbox group by 1 having count(*) > 1;

ALTER TABLE public.vanguard_telegram_inbox
  ADD COLUMN lease_token uuid,
  ADD COLUMN leased_until timestamptz,
  ADD COLUMN attempts integer NOT NULL DEFAULT 0;

CREATE UNIQUE INDEX vanguard_telegram_inbox_update_id_key
  ON public.vanguard_telegram_inbox ((payload->>'update_id'));

-- Przejecie rekordu. Bez p_token: nowa proba. Z p_token: przekazanie trwajacej proby (VPS -> Edge);
-- token sie zmienia, wiec poprzedni wlasciciel nie zakonczy juz rekordu, a drugie przekazanie odpadnie.
-- 7 minut to wiecej niz maksymalny czas zycia funkcji Edge (400 s): wygasly lease oznacza martwego workera.
CREATE FUNCTION public.claim_telegram_inbox(p_id uuid, p_token uuid DEFAULT NULL)
RETURNS SETOF public.vanguard_telegram_inbox
LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  UPDATE public.vanguard_telegram_inbox AS i
  SET status = 'processing',
      attempts = i.attempts + CASE WHEN p_token IS NULL THEN 1 ELSE 0 END,
      lease_token = gen_random_uuid(),
      leased_until = now() + interval '7 minutes',
      updated_at = now()
  WHERE i.id = p_id
    AND CASE WHEN p_token IS NULL
      THEN i.attempts < 3 AND (i.status = 'pending'
        OR (i.status = 'processing' AND (i.leased_until IS NULL OR i.leased_until < now())))
      ELSE i.status = 'processing' AND i.lease_token = p_token END
  RETURNING i.*;
$$;

CREATE FUNCTION public.complete_telegram_inbox(p_id uuid, p_token uuid) RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  WITH done AS (
    UPDATE public.vanguard_telegram_inbox
    SET status = 'completed', lease_token = NULL, leased_until = NULL, updated_at = now()
    WHERE id = p_id AND status = 'processing' AND lease_token = p_token
    RETURNING 1)
  SELECT EXISTS (SELECT 1 FROM done);
$$;

-- Wraca do kolejki (watchdog ponowi) albo, po trzeciej probie, konczy jako 'failed'.
CREATE FUNCTION public.fail_telegram_inbox(p_id uuid, p_token uuid, p_error text) RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  WITH done AS (
    UPDATE public.vanguard_telegram_inbox
    SET status = CASE WHEN attempts >= 3 THEN 'failed' ELSE 'pending' END,
        lease_token = NULL, leased_until = NULL, error_log = left(p_error, 4000), updated_at = now()
    WHERE id = p_id AND status = 'processing' AND lease_token = p_token
    RETURNING 1)
  SELECT EXISTS (SELECT 1 FROM done);
$$;

REVOKE ALL ON FUNCTION public.claim_telegram_inbox(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.complete_telegram_inbox(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fail_telegram_inbox(uuid, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_telegram_inbox(uuid, uuid) TO service_role, sparky_worker;
GRANT EXECUTE ON FUNCTION public.complete_telegram_inbox(uuid, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.fail_telegram_inbox(uuid, uuid, text) TO service_role, sparky_worker;

CREATE OR REPLACE FUNCTION public.vanguard_inbox_watchdog()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_rec record;
  v_key text;
  v_count integer := 0;
  v_user_id uuid := '165ae341-670c-46ce-82dc-434c4dbfcdfd'::uuid;
  v_chat_id bigint;
  v_msg_id bigint;
  v_dur integer;
  v_is_voice boolean;
  v_buttons jsonb := '[]'::jsonb;
  v_text text;
BEGIN
  -- 1. Rekordy przejete bez lease (wersja sprzed tej migracji): ciche zamkniecie po 15 min.
  UPDATE public.vanguard_telegram_inbox
  SET status = 'timeout', updated_at = now(),
      error_log = coalesce(error_log, '') || E'\n[watchdog] silent timeout for older record'
  WHERE status = 'processing' AND attempts = 0
    AND created_at < now() - interval '15 minutes';

  -- 2. Ponowienie: wygasly lease, nieudana proba albo zgubione wywolanie Edge.
  --    Glosowki z attempts = 0 czekaja w trwalej kolejce pgmq, wiec ich nie dublujemy.
  SELECT secret INTO v_key FROM public._trigger_secrets WHERE name = 'service_role_key';
  FOR v_rec IN
    UPDATE public.vanguard_telegram_inbox
    SET status = 'pending', lease_token = NULL, leased_until = NULL, updated_at = now()
    WHERE attempts < 3
      AND created_at >= now() - interval '30 minutes'
      AND (
        (status = 'processing' AND attempts > 0
          AND coalesce(leased_until, updated_at + interval '7 minutes') < now())
        OR (status = 'pending' AND (attempts > 0 OR coalesce(worker_type, 'edge') <> 'vps')
          AND updated_at < now() - CASE WHEN worker_type = 'vps' THEN interval '300 seconds' ELSE interval '90 seconds' END)
      )
    RETURNING *
  LOOP
    IF (v_rec.payload->'message'->'voice') IS NOT NULL OR (v_rec.payload->'message'->'audio') IS NOT NULL THEN
      PERFORM pgmq.send('sparky_jobs', jsonb_build_object(
        'type', 'transcribe_telegram_voice',
        'payload', jsonb_build_object('inbox_id', v_rec.id)));
    ELSE
      PERFORM net.http_post(
        url := 'https://pdvqkgfsqziqlhptatgf.supabase.co/functions/v1/vanguard-telegram-worker',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || coalesce(v_key, '')),
        body := jsonb_build_object('record', row_to_json(v_rec)));
    END IF;
  END LOOP;

  -- 3. Koniec prob: wyczerpany lease, stara nieudana proba, glosowka po trzech bledach (VPS sam nie powiadamia),
  --    tekst, ktorego Edge nie przejal w 30 min, albo rekord bez lease (edge > 90 s, vps > 300 s).
  FOR v_rec IN
    UPDATE public.vanguard_telegram_inbox
    SET status = 'timeout', lease_token = NULL, leased_until = NULL, updated_at = now(),
        error_log = coalesce(error_log, '') || E'\n[watchdog] processing timed out at ' || now()::text
    WHERE (status = 'processing' AND attempts > 0
        AND coalesce(leased_until, updated_at + interval '7 minutes') < now())
      OR (status = 'pending' AND attempts > 0
        AND created_at < now() - interval '30 minutes' AND updated_at < now() - interval '90 seconds')
      OR (status = 'failed' AND worker_type = 'vps' AND attempts >= 3)
      OR (status = 'pending' AND attempts = 0 AND coalesce(worker_type, 'edge') <> 'vps'
        AND created_at BETWEEN now() - interval '2 hours' AND now() - interval '30 minutes')
      OR (status = 'processing' AND attempts = 0 AND (
        (coalesce(worker_type, 'edge') = 'edge' AND updated_at < now() - interval '90 seconds')
        OR (worker_type = 'vps' AND updated_at < now() - interval '300 seconds')))
    RETURNING *
  LOOP
    v_count := v_count + 1;
    v_msg_id := (v_rec.payload->'message'->>'message_id')::bigint;
    v_dur := coalesce((v_rec.payload->'message'->'voice'->>'duration')::integer,
                      (v_rec.payload->'message'->'audio'->>'duration')::integer);
    v_is_voice := (v_rec.payload->'message'->'voice') IS NOT NULL
               OR (v_rec.payload->'message'->'audio') IS NOT NULL;
    IF v_chat_id IS NULL THEN
      v_chat_id := (v_rec.payload->'message'->'chat'->>'id')::bigint;
    END IF;

    INSERT INTO public.audit_events (user_id, event_type, severity, message, metadata)
    VALUES (
      v_user_id, 'voice_processing_timeout', 'error',
      'Wiadomosc w inbox przekroczyla limit czasu (watchdog)',
      jsonb_build_object(
        'inbox_id', v_rec.id,
        'worker_type', coalesce(v_rec.worker_type, 'edge'),
        'attempts', v_rec.attempts,
        'voice_duration_seconds', v_dur,
        'message_id', v_msg_id
      )
    );

    IF v_is_voice AND jsonb_array_length(v_buttons) < 5 THEN
      v_buttons := v_buttons || jsonb_build_array(jsonb_build_array(jsonb_build_object(
        'text', '🔄 Ponów' || CASE WHEN v_dur IS NOT NULL
          THEN format(' (%s:%s)', v_dur / 60, lpad((v_dur % 60)::text, 2, '0')) ELSE '' END,
        'callback_data', 'retry_inbox:' || v_rec.id::text
      )));
    END IF;
  END LOOP;

  -- 4. Jeden zbiorczy alert na cykl.
  IF v_count > 0 AND v_chat_id IS NOT NULL THEN
    v_text := CASE WHEN v_count = 1
      THEN '⚠️ Wiadomość nie została przetworzona w limicie czasu.'
      ELSE format('⚠️ %s wiadomości nie zostało przetworzonych w limicie czasu.', v_count) END;
    IF jsonb_array_length(v_buttons) > 0 THEN
      v_text := v_text || ' Możesz ponowić głosówkę przyciskiem poniżej.';
    END IF;

    INSERT INTO public.outbound_messages (user_id, chat_id, payload, status, priority)
    VALUES (
      v_user_id, v_chat_id,
      jsonb_build_object('method', 'sendMessage', 'body',
        jsonb_build_object('chat_id', v_chat_id, 'text', v_text)
        || CASE WHEN jsonb_array_length(v_buttons) > 0
             THEN jsonb_build_object('reply_markup', jsonb_build_object('inline_keyboard', v_buttons))
             ELSE '{}'::jsonb END),
      'pending', 10
    );
  END IF;

  RETURN v_count;
END;
$$;
