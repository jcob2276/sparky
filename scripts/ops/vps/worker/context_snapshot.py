"""Snapshot 90 dni (stream, Oura, Strava, refleksje) jako zwarty Markdown dla Gemini."""
import logging

log = logging.getLogger("context_cache_builder")


def build_90d_snapshot(conn, user_id, window_start, window_end):
    """Pobiera i formatuje dane z 4 źródeł w chronologiczny, tokeno-oszczędny Markdown."""
    log.info("Pobieranie danych z 90 dni dla user_id=%s...", user_id)

    # 1. vanguard_stream
    stream_rows = conn.execute(
        """SELECT created_at, category, content
           FROM vanguard_stream
           WHERE user_id = %s AND created_at >= %s AND created_at <= %s
           ORDER BY created_at ASC""",
        (user_id, window_start, window_end)
    ).fetchall()

    # 2. oura_daily_summary
    oura_rows = conn.execute(
        """SELECT date, readiness_score, sleep_score, total_sleep_hours, hrv_avg, rhr_avg, steps, active_calories
           FROM oura_daily_summary
           WHERE user_id = %s AND date >= %s::date AND date <= %s::date
           ORDER BY date ASC""",
        (user_id, window_start, window_end)
    ).fetchall()

    # 3. strava_activities_clean
    strava_rows = conn.execute(
        """SELECT name, sport_type, start_date, elapsed_time, distance, hr_avg, pace_sec_per_km
           FROM strava_activities_clean
           WHERE user_id = %s AND start_date >= %s AND start_date <= %s
           ORDER BY start_date ASC""",
        (user_id, window_start, window_end)
    ).fetchall()

    # 4. daily_reconciliations
    reconcil_rows = conn.execute(
        """SELECT date, day_score, user_response, events_summary
           FROM daily_reconciliations
           WHERE user_id = %s AND created_at >= %s AND created_at <= %s
           ORDER BY date ASC""",
        (user_id, window_start, window_end)
    ).fetchall()

    log.info(
        "Pobrano: stream=%d, oura=%d, strava=%d, reconciliations=%d",
        len(stream_rows), len(oura_rows), len(strava_rows), len(reconcil_rows)
    )

    # Organizacja wg daty (YYYY-MM-DD)
    timeline = {}

    def get_day(d_str):
        if d_str not in timeline:
            timeline[d_str] = {"oura": None, "strava": [], "stream": [], "reconcil": None}
        return timeline[d_str]

    for r in oura_rows:
        d_str = str(r["date"])
        get_day(d_str)["oura"] = r

    for r in strava_rows:
        if r["start_date"]:
            d_str = r["start_date"].strftime("%Y-%m-%d")
            get_day(d_str)["strava"].append(r)

    for r in stream_rows:
        if r["created_at"]:
            d_str = r["created_at"].strftime("%Y-%m-%d")
            get_day(d_str)["stream"].append(r)

    for r in reconcil_rows:
        d_str = str(r["date"])
        get_day(d_str)["reconcil"] = r

    # Budowanie Markdown
    lines = [
        "# PAMIĘĆ ABSOLUTNA DIGITAL TWINA — HISTORIA OSTATNICH 90 DNI JAKUBA",
        f"Zakres: {window_start.strftime('%Y-%m-%d')} do {window_end.strftime('%Y-%m-%d')}",
        f"Zestawienie: {len(stream_rows)} wpisów myśli/notatek, {len(oura_rows)} dni biometrii, {len(strava_rows)} treningów.",
        "",
        "---",
    ]

    for d_str in sorted(timeline.keys()):
        day_data = timeline[d_str]
        lines.append(f"\n## {d_str}")

        # Oura
        o = day_data["oura"]
        if o:
            parts = []
            if o.get("total_sleep_hours"):
                parts.append(f"Sen: {o['total_sleep_hours']:.1f}h")
            if o.get("sleep_score"):
                parts.append(f"Wynik snu: {o['sleep_score']}")
            if o.get("readiness_score"):
                parts.append(f"Gotowość: {o['readiness_score']}")
            if o.get("hrv_avg"):
                parts.append(f"HRV: {int(o['hrv_avg'])} ms")
            if o.get("rhr_avg"):
                parts.append(f"Tętno spoczynkowe: {int(o['rhr_avg'])} bpm")
            if o.get("steps"):
                parts.append(f"Kroki: {o['steps']}")
            if o.get("active_calories"):
                parts.append(f"Aktywne kcal: {o['active_calories']}")
            lines.append("- Biometria (Oura): " + " | ".join(parts))

        # Strava
        for s in day_data["strava"]:
            dist_km = f"{s['distance'] / 1000:.1f} km" if s.get("distance") else ""
            time_m = f"{s['elapsed_time'] // 60} min" if s.get("elapsed_time") else ""
            hr = f"śr. tętno {int(s['hr_avg'])} bpm" if s.get("hr_avg") else ""
            meta = ", ".join(filter(None, [dist_km, time_m, hr]))
            lines.append(f"- Trening ({s.get('sport_type') or 'Aktywność'}): {s.get('name', 'Trening')} ({meta})")

        # Stream
        for st in day_data["stream"]:
            t_str = st["created_at"].strftime("%H:%M")
            cat = f"[{st['category']}] " if st.get("category") else ""
            cnt = (st.get("content") or "").strip().replace("\n", " ")
            lines.append(f"- {t_str} {cat}{cnt}")

        # Reconcil
        rec = day_data["reconcil"]
        if rec:
            score = f"Ocena: {rec['day_score']}/10" if rec.get("day_score") is not None else ""
            resp = (rec.get("user_response") or "").strip().replace("\n", " ")
            lines.append(f"- Refleksja wieczorna: {score} {resp}".strip())

    snapshot_text = "\n".join(lines)
    return snapshot_text
