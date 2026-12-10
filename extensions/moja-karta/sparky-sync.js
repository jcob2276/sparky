// Działa na stronach web-aplikacji Sparky: w zwykłej zakładce i w ukrytej ramce, którą otwiera
// nowa karta. Używa zalogowanej sesji Sparky, pobiera zadania, Pięć zwycięstw i kalendarz,
// zapisuje je w rozszerzeniu i wykonuje odhaczenia zlecone z nowej karty.
// Token sesji nie opuszcza tej strony.
(() => {
  const BASE = "https://pdvqkgfsqziqlhptatgf.supabase.co";
  const ANON = "sb_publishable_hk5dxBIqAL5v3Xk-zgki5g_rcQ1LPSu"; // klucz publiczny (publishable), ten sam co w froncie Sparky
  const SESSION_KEY = "sb-pdvqkgfsqziqlhptatgf-auth-token";
  const CAL_DAYS = 7;

  const report = (status) => chrome.storage.local.set({ sparkySyncStatus: { at: Date.now(), status } });

  class SessionError extends Error {}
  function readSession() {
    const keys = Object.keys(localStorage).filter((k) => /^sb-.*-auth-token$/.test(k));
    const raw = localStorage.getItem(SESSION_KEY) || (keys[0] && localStorage.getItem(keys[0]));
    if (!raw) throw new SessionError("brak sesji, zaloguj się w Sparky");
    const s = JSON.parse(raw);
    if (!s.access_token) throw new SessionError("sesja bez access_token");
    if (s.expires_at && s.expires_at * 1000 < Date.now() + 30000) throw new SessionError("sesja wygasła");
    return s;
  }
  // Pełna aplikacja odświeża wygasły token kilka sekund po starcie, więc chwilę na to czekamy.
  // Na statycznej stronie (ramka-most) nikt go nie odświeży: od razu zgłaszamy, karta przełączy ramkę.
  const staticPage = location.pathname.endsWith(".html");
  async function session() {
    for (let i = 0; ; i++) {
      try { return readSession(); } catch (e) {
        if (staticPage || i >= 8) throw e;
        await new Promise((r) => setTimeout(r, 1500));
      }
    }
  }
  const headers = (s, extra) => ({ apikey: ANON, Authorization: "Bearer " + s.access_token, ...extra });
  const get = async (s, path) => {
    const r = await fetch(BASE + "/rest/v1/" + path, { headers: headers(s) });
    if (!r.ok) throw new Error("HTTP " + r.status + " " + (await r.text()).slice(0, 120));
    return r.json();
  };

  // Północ dzisiejszego dnia w Warszawie jako ISO (z właściwym przesunięciem DST).
  function warsawMidnightISO() {
    const day = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" });
    const noonUtc = new Date(day + "T12:00:00Z");
    const off = noonUtc.toLocaleString("en-US", { timeZone: "Europe/Warsaw", timeZoneName: "longOffset" }).match(/GMT([+-]\d{2}:\d{2})?/)[1] || "+00:00";
    return new Date(day + "T00:00:00" + off).toISOString();
  }

  let syncing = null;
  function sync() { return (syncing ||= doSync().finally(() => { syncing = null; })); }
  async function doSync() {
    try {
      const s = await session();
      const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" });
      const from = warsawMidnightISO();
      const to = new Date(Date.parse(from) + CAL_DAYS * 86400000).toISOString();
      let calErr = null;
      const [tasks, winRows, events, sections, done, oura] = await Promise.all([
        get(s, "todo_items?select=id,title,due_date,priority,is_important,scheduled_time,project_id,recurrence,category,section_id,tags" +
          "&status=eq.open&parent_task_id=is.null&order=due_date.asc.nullslast,sort_order.asc&limit=200"),
        get(s, "daily_wins?select=id,date,daily_win_tasks(id,slot,title,done,completed_at,category,project_id,target_value,checkpoint_id)&date=eq." + today + "&limit=1"),
        // Kalendarz Sparky: Google (sync przez webhook) + wydarzenia Sparky, treningi, Strava. Sen pomijamy.
        get(s, "vanguard_calendar?select=id,summary,start_time,end_time,is_all_day,location,category" +
          "&end_time=gt." + encodeURIComponent(from) + "&start_time=lt." + encodeURIComponent(to) +
          "&or=(event_id.is.null,event_id.not.like.oura_sleep_*)&order=start_time.asc&limit=200")
          .catch((e) => { calErr = e; return null; }),
        // sekcje zadań do wyboru przy edycji (brak = karta ukrywa wybór sekcji)
        get(s, "todo_sections?select=id,name&is_archived=eq.false&order=sort_order.asc&limit=50").catch(() => []),
        // „Zrobione dziś” na nowej karcie (od północy w Warszawie)
        get(s, "todo_items?select=id,title,section_id&status=eq.done&parent_task_id=is.null&completed_at=gte." +
          encodeURIComponent(warsawISO(today, "00:00")) + "&order=completed_at.desc&limit=30").catch(() => []),
        // ringi Oury obok zegara: ostatni zapisany dzień
        get(s, "oura_daily_summary?select=date,sleep_score,readiness_score,steps,total_sleep_hours,hrv_avg,rhr_avg&order=date.desc&limit=1").catch(() => null),
      ]);
      const row = winRows[0];
      const wins = ((row && row.daily_win_tasks) || []).filter((t) => (t.title || "").trim()).sort((a, b) => a.slot - b.slot);
      const at = Date.now();
      await chrome.storage.local.set({
        sparkyTasks: { at, tasks, sections, done },
        sparkyWins: { at, date: today, dayId: row ? row.id : null, wins },
        ...(oura ? { sparkyOura: { at, day: oura[0] || null } } : {}),
        ...(events ? { sparkyCalendar: { at, from, events } } : {}),
      });
      report("ok, " + tasks.length + " zadań, " + wins.length + " zwycięstw, " +
        (events ? events.length + " wydarzeń" : "kalendarz: " + calErr.message));
    } catch (e) {
      report((e instanceof SessionError ? "sesja: " : "błąd: ") + (e && e.message ? e.message : e));
    }
  }

  // po akcji potrzebna jest migawka zaczęta PO zapisie; trwająca synchronizacja mogła czytać stare dane
  async function resync() { if (syncing) await syncing; await sync(); }

  const JSON_H = { "Content-Type": "application/json", Prefer: "return=representation" };
  const patch = async (s, path, body) => {
    const r = await fetch(BASE + "/rest/v1/" + path, { method: "PATCH", headers: headers(s, JSON_H), body: JSON.stringify(body) });
    if (!r.ok) throw new Error("HTTP " + r.status + " " + (await r.text()).slice(0, 120));
    return r.json();
  };

  // Odhaczenie zwycięstwa: te same reguły co w aplikacji (done + completed_at,
  // wynik dnia "Z" gdy wszystko zrobione i jest notatka dnia, cofnięcie "Z" przy odznaczeniu).
  async function winToggle(s, a) {
    const ts = a.done ? new Date().toISOString() : null;
    if (!(await patch(s, "daily_win_tasks?id=eq." + encodeURIComponent(a.taskId), { done: a.done, completed_at: ts })).length)
      throw new Error("nie znaleziono zadania dnia");
    const day = (await get(s, "daily_wins?select=id,result,day_note,daily_win_tasks(title,done)&id=eq." + encodeURIComponent(a.dayId)))[0];
    if (day) {
      const allDone = (day.daily_win_tasks || []).every((t) => !t.title || t.done);
      const hasNote = Boolean((day.day_note || "").trim());
      const next = allDone && hasNote ? "Z" : (!allDone && day.result === "Z" ? null : undefined);
      if (next !== undefined && next !== day.result) await patch(s, "daily_wins?id=eq." + encodeURIComponent(a.dayId), { result: next });
    }
  }

  // Zadanie: compare-and-set jak setTodoStatus w Sparky (kolejne wystąpienie cykliczne tworzy trigger w bazie).
  // przywrócenie zadania, gdy w sekcji jest już otwarte o tym samym tytule
  function reopenError(e) {
    if (/todo_items_user_id_section_id_title_key/.test(e.message)) throw new Error("jest już otwarte zadanie o tym tytule");
    throw e;
  }

  async function todoStatus(s, a) {
    if (!a.todoId) throw new Error("brak id zadania");
    const id = "todo_items?id=eq." + encodeURIComponent(a.todoId);
    const body = a.done ? { status: "done", completed_at: new Date().toISOString() } : { status: "open", completed_at: null };
    await patch(s, id + (a.done ? "&status=neq.done" : "&status=eq.done"), body).catch(reopenError);
  }

  const cleanTags = (v) => (Array.isArray(v) ? v : []).map((x) => String(x).trim().toLowerCase().slice(0, 40)).filter(Boolean).slice(0, 8);
  // „2026-12-10” + „15:00:00” w czasie Warszawy -> znacznik czasu (kolumna scheduled_time to timestamptz)
  function warsawISO(date, time) {
    const [yy, mo, dd] = date.split("-").map(Number), [hh, mi] = time.split(":").map(Number);
    const guess = Date.UTC(yy, mo - 1, dd, hh, mi);
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Warsaw", hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" })
      .formatToParts(new Date(guess)).map((x) => [x.type, +x.value]));
    const offset = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - guess;
    return new Date(guess - offset).toISOString();
  }

  async function todoAdd(s, a) {
    const title = String(a.title || "").trim().slice(0, 300);
    if (!title) throw new Error("pusty tytuł");
    const uid = s.user && s.user.id;
    if (!uid) throw new Error("brak identyfikatora użytkownika w sesji");
    // id nadaje nowa karta: druga kopia skryptu (np. w otwartej zakładce Sparky) wstawia to samo id
    // i baza ją ignoruje, więc zadanie powstaje raz
    const newId = /^[0-9a-f-]{36}$/i.test(a.newId || "") ? { id: a.newId } : {};
    const extra = {};
    if (Array.isArray(a.tags) && a.tags.length) extra.tags = cleanTags(a.tags);
    if (a.section) {
      // sekcję szukamy po nazwie; gdy jej nie ma, zadanie ląduje bez sekcji, a nie przepada
      const rows = await get(s, "todo_sections?select=id&is_archived=eq.false&name=eq." + encodeURIComponent(String(a.section).slice(0, 60)) + "&limit=1");
      if (rows && rows[0]) extra.section_id = rows[0].id;
    }
    if (["urgent", "high", "normal", "low"].includes(a.priority)) extra.priority = a.priority;
    if (["praca", "cialo_trening", "duch_refleksja", "finanse", "relacje_rodzina", "odpoczynek_regeneracja"].includes(a.category)) extra.category = a.category;
    const r = await fetch(BASE + "/rest/v1/todo_items?on_conflict=id", { method: "POST",
      headers: headers(s, { "Content-Type": "application/json", Prefer: "resolution=ignore-duplicates,return=minimal" }),
      body: JSON.stringify({ ...newId, user_id: uid, title, is_important: Boolean(a.important), due_date: a.due || null, scheduled_time: a.due && a.time ? warsawISO(a.due, a.time) : null, ...extra }) });
    if (!r.ok) {
      const t = await r.text();
      // druga kopia skryptu trafia w to samo id i jest ignorowana, więc konflikt tytułu to prawdziwy duplikat
      if (/todo_items_user_id_section_id_title_key/.test(t)) throw new Error("takie zadanie już jest w tej sekcji (może zrobione lub odpuszczone)");
      throw new Error("HTTP " + r.status + " " + t.slice(0, 120));
    }
  }

  // edycja zadania z nowej karty: tylko pola, które przyszły w akcji
  async function todoUpdate(s, a) {
    if (!a.todoId) throw new Error("brak id zadania");
    const body = {};
    if (a.title !== undefined) {
      const t = String(a.title).trim().slice(0, 300);
      if (!t) throw new Error("pusty tytuł");
      body.title = t;
    }
    if (a.important !== undefined) body.is_important = Boolean(a.important);
    if (a.priority !== undefined && ["urgent", "high", "normal", "low"].includes(a.priority)) body.priority = a.priority;
    if (a.category === null) body.category = null;
    else if (a.category !== undefined && ["praca", "cialo_trening", "duch_refleksja", "finanse", "relacje_rodzina", "odpoczynek_regeneracja"].includes(a.category)) body.category = a.category;
    if (a.due !== undefined) {
      body.due_date = a.due || null;
      body.scheduled_time = a.due && a.time ? warsawISO(a.due, a.time) : null;
    }
    if (Array.isArray(a.tags)) body.tags = cleanTags(a.tags);
    if (a.sectionId === null) body.section_id = null;
    else if (/^[0-9a-f-]{36}$/i.test(a.sectionId || "")) body.section_id = a.sectionId;
    else if (a.section) {
      const rows = await get(s, "todo_sections?select=id&is_archived=eq.false&name=eq." + encodeURIComponent(String(a.section).slice(0, 60)) + "&limit=1");
      if (rows && rows[0]) body.section_id = rows[0].id;
    }
    if (!Object.keys(body).length) return;
    const rows = await patch(s, "todo_items?id=eq." + encodeURIComponent(a.todoId), body).catch((e) => {
      if (/todo_items_user_id_section_id_title_key/.test(e.message)) throw new Error("w tej sekcji jest już zadanie o takim tytule");
      if (/recurrence_requires_due_date|due_date/.test(e.message) && a.due === null) throw new Error("zadanie cykliczne musi mieć termin");
      throw e;
    });
    if (!rows.length) throw new Error("nie znaleziono zadania");
  }
  // „odpuść”: tak samo jak w Sparky (status dropped), z możliwością cofnięcia
  async function todoDrop(s, a) {
    if (!a.todoId) throw new Error("brak id zadania");
    const id = "todo_items?id=eq." + encodeURIComponent(a.todoId);
    await patch(s, id + (a.undo ? "&status=eq.dropped" : "&status=eq.open"), { status: a.undo ? "open" : "dropped" }).catch(reopenError);
  }

  // przełożenie wielu zadań naraz: jedna akcja, jedna synchronizacja na końcu
  async function todoReschedule(s, a) {
    let failed = 0;
    for (const x of a.items || []) {
      try { await todoUpdate(s, { todoId: x.id, due: x.due, time: x.time }); } catch { failed++; }
    }
    if (failed) throw new Error(`nie przełożono ${failed} z ${a.items.length}`);
  }

  const HANDLERS = { win: winToggle, todoStatus, todoAdd, todoUpdate, todoDrop, todoReschedule };
  let lastApplied = null;
  async function apply(a) {
    if (!a || a.id === lastApplied) return;
    lastApplied = a.id;
    const result = { id: a.id, ok: false, error: "" };
    try {
      const s = await session();
      const handler = HANDLERS[a.kind || "win"];
      if (!handler) throw new Error("nieznana akcja: " + a.kind);
      await handler(s, a);
      await resync();
      result.ok = true;
    } catch (e) {
      // Bez sesji nie odpowiadamy: nowa karta przełączy ramkę na pełną aplikację, która ją odświeży.
      if (e instanceof SessionError) { lastApplied = null; report("sesja: " + e.message); return; }
      result.error = e && e.message ? e.message : String(e);
    }
    chrome.storage.local.set({ sparkyActionResult: result });
  }

  chrome.storage.onChanged.addListener((ch, area) => {
    if (area === "local" && ch.sparkyAction && ch.sparkyAction.newValue) apply(ch.sparkyAction.newValue);
  });
  // akcja zlecona, zanim ta strona się załadowała (np. ramkę Sparky otworzyła nowa karta)
  chrome.storage.local.get(["sparkyAction", "sparkyActionResult"]).then((r) => {
    const a = r.sparkyAction;
    if (a && (!r.sparkyActionResult || r.sparkyActionResult.id !== a.id) && Date.now() - a.at < 60000) apply(a);
  });

  sync();
  setInterval(sync, 2 * 60 * 1000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) sync(); });
})();
