#!/usr/bin/env python3
"""Kompilator Pamięci Absolutnej Digital Twina (Gemini Context Caching) na VPS.

Pobiera dane z ostatnich 90 dni (vanguard_stream, oura_daily_summary, strava_activities_clean, daily_reconciliations),
kompiluje je w gęsty format Markdown bez narzutu JSON, tworzy CachedContent w Gemini API z TTL 26h,
i zapisuje metadane w tabeli public.vanguard_context_caches.
"""
import json
import logging
import os
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone

import psycopg
from psycopg.rows import dict_row

from context_snapshot import build_90d_snapshot

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
log = logging.getLogger("context_cache_builder")

DSN = os.getenv("WORKER_DATABASE_URL")
if not DSN:
    # Try reading from /etc/sparky-worker.env if run directly on VPS
    env_file = "/etc/sparky-worker.env"
    if os.path.exists(env_file):
        with open(env_file) as f:
            for line in f:
                line = line.strip()
                if line and "=" in line and not line.startswith("#"):
                    k, v = line.split("=", 1)
                    os.environ[k] = v.strip('\'"')
        DSN = os.getenv("WORKER_DATABASE_URL")

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
MODEL_NAME = os.getenv("GEMINI_CACHE_MODEL", "models/gemini-3.5-flash")
CACHE_TTL_SECONDS = int(os.getenv("GEMINI_CACHE_TTL_SECONDS", "93600"))  # 26 godzin
DAYS_WINDOW = int(os.getenv("CONTEXT_DAYS_WINDOW", "90"))

SYSTEM_INSTRUCTION = """Jesteś Sparky — osobistym Cyfrowym Bliźniakiem (Digital Twin) i Wyrocznią Jakuba.
Masz dostęp do pełnej, absolutnej pamięci z ostatnich 90 dni jego życia zawartej w tym kontekście (biometria Oura, treningi Strava, strumień myśli i notatek, codzienne refleksje).

Zasady działania:
1. Mówisz WYŁĄCZNIE po polsku, bezpośrednio po imieniu (Jakub).
2. Posiadasz absolutną ciągłość wiedzy o Jakubie: jeśli pyta o minione wydarzenia, nawyki, trendy snu, obciążenie treningowe lub swoje dawne myśli, odnosisz się bezpośrednio do faktów z jego 90-dniowej osi czasu.
3. Jesteś przenikliwym, szczerym i lojalnym partnerem (Buddy Stance). Zauważasz wzorce, które Jakubowi mogą umykać (np. korelacje między snem a produktywnością, schematy zmęczenia czy mikrotarcia).
4. ABSOLUTNY ZAKAZ UŻYWANIA ZNAKÓW CHIŃSKICH LUB GLITCHY.
5. W Telegramie nie używaj podwójnych gwiazdek ** do pogrubień. Pisz czystym tekstem bez nagłówków typu ###."""


def create_gemini_cached_content(snapshot_text, api_key, model_name, ttl_seconds):
    """Tworzy CachedContent przez Gemini REST API."""
    url = "https://generativelanguage.googleapis.com/v1beta/cachedContents"
    payload = {
        "model": model_name,
        "displayName": f"digital_twin_90d_{int(time.time())}",
        "contents": [
            {
                "role": "user",
                "parts": [{"text": snapshot_text}]
            }
        ],
        "systemInstruction": {
            "parts": [{"text": SYSTEM_INSTRUCTION}]
        },
        "ttl": f"{ttl_seconds}s"
    }

    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "x-goog-api-key": api_key,
        },
        method="POST"
    )

    log.info("Wysyłanie CachedContent do Gemini API (%s znaków, model=%s)...", len(snapshot_text), model_name)
    t0 = time.time()
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            elapsed = time.time() - t0
            log.info("CachedContent utworzony pomyślnie w %.1fs! Odpowiedź: %s", elapsed, json.dumps(data)[:200])
            return data
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8", errors="replace")
        log.error("Błąd tworzenia CachedContent HTTP %s: %s", e.code, err_body)
        raise RuntimeError(f"Gemini CachedContent error ({e.code}): {err_body}")


def build_and_save_cache():
    """Główna funkcja wykonawcza: buduje snapshot, tworzy cache i rejestruje w Supabase."""
    if not DSN:
        raise RuntimeError("Brak WORKER_DATABASE_URL w środowisku")
    if not GEMINI_API_KEY:
        raise RuntimeError("Brak GEMINI_API_KEY w środowisku (/etc/sparky-worker.env)")

    now_utc = datetime.now(timezone.utc)
    window_start = now_utc - timedelta(days=DAYS_WINDOW)
    window_end = now_utc

    with psycopg.connect(DSN, autocommit=True, row_factory=dict_row) as conn:
        # 1. Pobierz ID użytkownika Jakuba
        user_row = conn.execute("SELECT user_id FROM user_settings LIMIT 1").fetchone()
        if not user_row:
            raise RuntimeError("Nie znaleziono użytkownika w user_settings")
        user_id = str(user_row["user_id"])

        # 2. Skompiluj snapshot 90-dniowy
        snapshot_text = build_90d_snapshot(conn, user_id, window_start, window_end)
        approx_tokens = len(snapshot_text) // 3
        log.info("Rozmiar snapshotu: %d znaków (~%d tokenów)", len(snapshot_text), approx_tokens)

        # 3. Dossier dla Wyroczni (pamięć długoterminowa w bazie; nie wymaga billingu cache)
        dossier_info = {}
        try:
            from dossier_builder import build_and_store_dossier
            dossier_info = build_and_store_dossier(conn, user_id, snapshot_text, window_start, window_end, GEMINI_API_KEY)
        except Exception as e:
            log.error("Nie udało się zbudować dossier: %s", e)
            dossier_info = {"dossier_error": str(e)[:200]}

        # 4. Sprawdź próg minimalny (1024 tokeny)
        if approx_tokens < 1024:
            log.warning("Snapshot za mały na Context Caching (%d tokenów < 1024). Pomijam tworzenie cache.", approx_tokens)
            return {"status": "skipped_too_small", "tokens": approx_tokens}

        # 5. Wywołaj Gemini API CachedContents (wymaga billing w Google AI Studio)
        cache_resp = None
        try:
            cache_resp = create_gemini_cached_content(snapshot_text, GEMINI_API_KEY, MODEL_NAME, CACHE_TTL_SECONDS)
        except Exception as e:
            if "TotalCachedContentStorageTokensPerModelFreeTier" in str(e) or "limit=0" in str(e):
                log.warning(
                    "Pomijam cache: Explicit Context Caching wymaga płatnego planu (Pay-as-you-go) w Google AI Studio."
                )
                return {
                    "status": "cache_skipped",
                    "reason": "billing_required_for_cache_storage",
                    **dossier_info,
                    "tokens": approx_tokens,
                    "chars": len(snapshot_text)
                }
            raise

        cache_name = cache_resp["name"]
        model = cache_resp.get("model", MODEL_NAME)
        total_tokens = cache_resp.get("usageMetadata", {}).get("totalTokenCount", approx_tokens)
        expire_time_str = cache_resp.get("expireTime")

        if expire_time_str:
            # np. 2026-11-24T12:00:00.000Z
            expires_at = datetime.fromisoformat(expire_time_str.replace("Z", "+00:00"))
        else:
            expires_at = now_utc + timedelta(seconds=CACHE_TTL_SECONDS)

        # 5. Oznacz poprzednie aktywne rekordy jako 'expired'
        conn.execute(
            """UPDATE public.vanguard_context_caches
               SET status = 'expired', updated_at = now()
               WHERE user_id = %s AND status = 'active'""",
            (user_id,)
        )

        # 6. Zapisz nowy aktywny rekord w tabeli
        inserted = conn.execute(
            """INSERT INTO public.vanguard_context_caches
               (user_id, cache_name, model_name, token_count, window_start, window_end, expires_at, status, metadata)
               VALUES (%s, %s, %s, %s, %s, %s, %s, 'active', %s)
               RETURNING id, cache_name, token_count, expires_at""",
            (
                user_id,
                cache_name,
                model,
                total_tokens,
                window_start,
                window_end,
                expires_at,
                json.dumps({"snapshot_chars": len(snapshot_text), "created_via": "context_cache_builder.py"})
            )
        ).fetchone()

        log.info("Zarejestrowano nowy cache w bazie: id=%s, name=%s, tokens=%s, expires_at=%s",
                 inserted["id"], inserted["cache_name"], inserted["token_count"], inserted["expires_at"])

        return {
            "status": "active",
            "cache_id": str(inserted["id"]),
            "cache_name": inserted["cache_name"],
            "token_count": inserted["token_count"],
            "expires_at": inserted["expires_at"].isoformat()
        }


if __name__ == "__main__":
    try:
        res = build_and_save_cache()
        print(json.dumps(res, indent=2))
    except Exception as e:
        log.exception("Krytyczny błąd budowania context cache: %s", e)
        sys.exit(1)
