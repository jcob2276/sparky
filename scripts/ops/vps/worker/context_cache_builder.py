#!/usr/bin/env python3
"""Nocny job `build_context_cache` na VPS: 90 dni danych -> snapshot Markdown -> dossier dla Wyroczni.

Nazwa joba i pliku jest historyczna (pg_cron `build-context-cache-daily` i kolejka jej używają).
"""
import json
import logging
import os
import sys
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
DAYS_WINDOW = int(os.getenv("CONTEXT_DAYS_WINDOW", "90"))


def build_and_save_cache():
    """Buduje snapshot i zapisuje dossier."""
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

        # 3. Dossier dla Wyroczni (pamięć długoterminowa w bazie)
        # Błąd nie ponawia joba: następna próba jest nazajutrz, a Wyrocznia ma poprzednie dossier.
        try:
            from dossier_builder import build_and_store_dossier
            dossier_info = build_and_store_dossier(conn, user_id, snapshot_text, window_start, window_end, GEMINI_API_KEY)
        except Exception as e:
            log.error("Nie udało się zbudować dossier: %s", e)
            dossier_info = {"dossier_error": str(e)[:200]}

        return {**dossier_info, "tokens": approx_tokens, "chars": len(snapshot_text)}


if __name__ == "__main__":
    try:
        res = build_and_save_cache()
        print(json.dumps(res, indent=2))
    except Exception as e:
        log.exception("Krytyczny błąd budowania dossier: %s", e)
        sys.exit(1)
