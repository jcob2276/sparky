"use strict";
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ---------- konfiguracja ----------
// W ustawieniach zostają tylko imię i zdjęcia. Miasto bierzemy z lokalizacji (zapisane miasto to zapas).
const DEFAULT_CFG = { name: "Kuba", city: "Warszawa", photoMode: "bing", photos: "" };
const cfg = { ...DEFAULT_CFG, ...JSON.parse(localStorage.getItem("cfg") || "{}") };
delete cfg.vps; delete cfg.ics;
const saveCfg = () => localStorage.setItem("cfg", JSON.stringify(cfg));
const VPS_URL = "http://sparky-vps:8765"; // Centrum sterowania na VPS-ie, dostępne tylko przez Tailscale

// ---------- zegar i powitanie ----------
function tick() {
  const now = new Date(), h = now.getHours();
  $("clock").textContent = now.toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" });
  $("date").textContent = now.toLocaleDateString("pl-PL", { weekday: "long", day: "numeric", month: "long" });
}
tick();
setInterval(tick, 1000);

// ---------- wyszukiwarka i paleta poleceń ----------
// Zwykły tekst = Google (albo adres). „>” szuka w zadaniach, wydarzeniach i skrótach. „+” dodaje zadanie.
let palItems = [], palSel = 0;
function paletteResults(v) {
  if (v.startsWith("+")) {
    const q = parseQuickTask(v.slice(1));
    if (!q.title) return [{ kind: "hint", label: "Wpisz zadanie, np. „+ raport pt 15:00”" }];
    return [{ kind: "add", icon: "＋", label: "Dodaj zadanie: " + (quickPreview(q) || `„${q.title}”`), run: () => addQuickTask(q) }];
  }
  const explicit = v.startsWith(">");
  const query = (explicit ? v.slice(1) : v).trim().toLowerCase();
  const fold = (x) => x.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l");
  const fq = fold(query);
  const hit = (x) => !fq || fold(x).includes(fq);
  const out = [];
  (lastTaskSnap ? lastTaskSnap.tasks : []).filter((t) => hit(t.title)).slice(0, 5).forEach((t) =>
    out.push({ kind: "task", icon: "✅", label: t.title, sub: dueLabel({ due: t.due_date, time: hhmm(t.scheduled_time) }, todayKey()), run: () => (location.href = SPARKY_URL + "/todo") }));
  const now = new Date();
  (calSnap ? calSnap.events : []).filter((e) => new Date(e.end_time) > now && hit(e.summary || "")).slice(0, 4).forEach((e) => {
    const d = new Date(e.start_time);
    out.push({ kind: "event", icon: "📅", label: e.summary, sub: WD[d.getDay()] + " " + d.toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" }), run: () => (location.href = SPARKY_URL + "/kalendarz") });
  });
  links.filter((l) => hit(l.name) || hit(l.url)).slice(0, 4).forEach((l) =>
    out.push({ kind: "link", icon: "↗", label: l.name, sub: l.url.replace(/^https?:\/\//, ""), run: () => (location.href = l.url) }));
  if (explicit) return out.length ? out : [{ kind: "hint", label: "Nic nie znaleziono" }];
  // domyślnie szukamy w Sparky; Google zawsze zostaje pod ręką jako ostatnia pozycja
  out.push({ kind: "web", icon: "🔍", label: "Szukaj w Google: " + v.trim(), run: () => (location.href = "https://www.google.com/search?q=" + encodeURIComponent(v.trim())) });
  return out;
}
function renderPalette() {
  const v = $("q").value, box = $("palette");
  if (!v.trim()) { box.hidden = true; palItems = []; $("q").setAttribute("aria-expanded", "false"); return; }
  palItems = paletteResults(v);
  palSel = Math.min(palSel, palItems.length - 1);
  box.innerHTML = palItems.map((it, i) => `<div class="pal-item${it.kind === "hint" ? " hint" : ""}${i === palSel && it.kind !== "hint" ? " sel" : ""}" data-i="${i}" role="option">` +
    (it.icon ? `<span class="pi">${esc(it.icon)}</span>` : "") + `<span class="pl">${esc(it.label)}</span>` + (it.sub ? `<span class="ps">${esc(it.sub)}</span>` : "") + `</div>`).join("");
  box.hidden = false;
  $("q").setAttribute("aria-expanded", "true");
}
function runPalette(i) {
  const it = palItems[i];
  if (!it || !it.run) return;
  $("q").value = "";
  renderPalette();
  it.run();
}
$("q").addEventListener("input", () => { palSel = 0; renderPalette(); });
$("q").addEventListener("keydown", (e) => {
  if ($("palette").hidden) return;
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    const n = palItems.length;
    palSel = (palSel + (e.key === "ArrowDown" ? 1 : -1) + n) % n;
    renderPalette();
  } else if (e.key === "Escape") { $("q").value = ""; renderPalette(); }
});
$("q").addEventListener("blur", () => setTimeout(() => { $("palette").hidden = true; }, 150));
$("q").addEventListener("focus", renderPalette);
$("palette").addEventListener("mousedown", (e) => {
  const el = e.target.closest(".pal-item");
  if (el) { e.preventDefault(); runPalette(+el.dataset.i); }
});
$("search").addEventListener("submit", (e) => {
  const v = $("q").value.trim();
  if (/^[>+]/.test(v)) { e.preventDefault(); runPalette(palSel); return; }
  e.preventDefault();
  if (/^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(v) && !v.includes(" ")) location.href = v.startsWith("http") ? v : "https://" + v;
  else if (v) runPalette(palSel);
});

const todayKey = () => new Date().toLocaleDateString("sv-SE");
localStorage.removeItem("focus");

// ---------- zdjęcia w tle ----------
// Zdjęcia są trzymane lokalnie (Cache Storage), a następne jest pobierane na zapas,
// więc nowa karta pokazuje tło natychmiast, bez czekania na sieć.
const BING = "https://www.bing.com/HPImageArchive.aspx?format=js&idx=0&n=8&mkt=pl-PL";
let photos = [];   // { url, title }
let photoIdx = 0, layer = 0, firstPaint = true;

async function photoSrc(url) {
  try {
    const cache = await caches.open("photos");
    let res = await cache.match(url);
    if (!res) {
      res = await fetch(url);
      if (!res.ok) throw new Error("HTTP " + res.status);
      await cache.put(url, res.clone());
    }
    return URL.createObjectURL(await res.blob());
  } catch {
    return url;
  }
}

async function pruneCache() {
  try {
    const cache = await caches.open("photos");
    const keep = new Set(photos.map((p) => p.url));
    for (const req of await cache.keys()) if (!keep.has(req.url)) await cache.delete(req);
  } catch { /* cache niedostępny: zostaje bez sprzątania */ }
}

async function fetchBing() {
  const cache = JSON.parse(localStorage.getItem("bingCache") || "null");
  if (cache && cache.day === todayKey() && cache.items.length) return cache.items;
  try {
    const j = await (await fetch(BING)).json();
    const items = j.images.map((i) => ({ url: "https://www.bing.com" + i.urlbase + "_UHD.jpg", title: i.copyright || i.title || "" }));
    localStorage.setItem("bingCache", JSON.stringify({ day: todayKey(), items }));
    return items;
  } catch {
    return cache ? cache.items : [];
  }
}

async function showPhoto(i) {
  if (!photos.length) return;
  photoIdx = (i + photos.length) % photos.length;
  const p = photos[photoIdx];
  const src = await photoSrc(p.url);
  const img = new Image();
  img.onload = () => {
    const next = $(layer ? "photoB" : "photoA"), prev = $(layer ? "photoA" : "photoB");
    if (firstPaint) { next.style.transition = "none"; }
    next.style.backgroundImage = `url("${src}")`;
    next.classList.add("on");
    prev.classList.remove("on");
    layer = 1 - layer;
    $("credit").textContent = p.title;
    if (firstPaint) { firstPaint = false; requestAnimationFrame(() => (next.style.transition = "")); }
    photoSrc(photos[(photoIdx + 1) % photos.length].url); // zapas na następną kartę
  };
  img.src = src;
}

// Jedno zdjęcie na 45 minut, wspólne dla wszystkich kart. Przycisk 🖼 przesuwa o jedno
// i to przesunięcie też obowiązuje w kolejnych kartach.
const PHOTO_SLOT_MS = 45 * 60 * 1000;
const photoSlot = () => Math.floor(Date.now() / PHOTO_SLOT_MS) + Number(localStorage.getItem("photoOffset") || 0);
(() => {
  localStorage.removeItem("photoSeed");
  if (cfg.photoMode === "gradient") return;
  if (cfg.photoMode === "custom") {
    photos = cfg.photos.split("\n").map((s) => s.trim()).filter(Boolean).map((url) => ({ url, title: "" }));
    showPhoto(photoSlot());
  } else {
    // od razu z ostatniej listy zapisanej lokalnie, bez czekania na sieć
    const cached = JSON.parse(localStorage.getItem("bingCache") || "null");
    if (cached && cached.items.length) { photos = cached.items; showPhoto(photoSlot()); }
    fetchBing().then((items) => {
      if (!items.length) return;
      const hadPhotos = photos.length > 0;
      photos = items;
      if (!hadPhotos) showPhoto(photoSlot());
      pruneCache();
    });
  }
  // otwarta karta też zmienia zdjęcie, gdy minie 45 minut
  setInterval(() => {
    if (photos.length && photoSlot() % photos.length !== photoIdx) showPhoto(photoSlot());
  }, 60 * 1000);
})();
function nextPhoto() {
  localStorage.setItem("photoOffset", String(Number(localStorage.getItem("photoOffset") || 0) + 1));
  showPhoto(photoSlot());
}

// ---------- cytaty ----------
let qi = -1;
const ALL_QUOTES = [...TRANSURFING.map((t) => [t, "Transerfing"]), ...QUOTES];
function showQuote(fade) {
  const last = Number(localStorage.getItem("lastQuote") ?? -1);
  // dwa na trzy to Transerfing, reszta to dotychczasowe cytaty
  const transurf = Math.random() < 2 / 3;
  const from = transurf ? 0 : TRANSURFING.length, count = transurf ? TRANSURFING.length : QUOTES.length;
  do { qi = from + Math.floor(Math.random() * count); } while (qi === last);
  localStorage.setItem("lastQuote", String(qi));
  const [text, author] = ALL_QUOTES[qi];
  const el = $("quote");
  const paint = () => {
    el.innerHTML = `„${esc(text)}”${author ? `<cite>${esc(author)}</cite>` : ""}`;
    el.classList.remove("fade");
  };
  if (fade) { el.classList.add("fade"); setTimeout(paint, 350); } else paint();
}
showQuote(false);
$("quote").onclick = () => showQuote(true);

// ---------- skróty ----------
const DEFAULT_LINKS = [
  { name: "YouTube", url: "https://youtube.com" },
  { name: "Gmail", url: "https://mail.google.com" },
  { name: "Claude", url: "https://claude.ai" },
  { name: "GitHub", url: "https://github.com" },
  { name: "Netflix", url: "https://netflix.com" },
  { name: "Spotify", url: "https://open.spotify.com" },
];
let links = JSON.parse(localStorage.getItem("links") || "null") || DEFAULT_LINKS;
const saveLinks = () => localStorage.setItem("links", JSON.stringify(links));

// Ikona: Google s2 zna logo popularnych stron; ikona z historii Chrome jest zapasem
// (dla stron, których nie odwiedzałeś, Chrome zwraca szarą kulę zamiast błędu).
function iconFor(url) {
  let host = "";
  try { host = new URL(url).hostname; } catch { /* zły adres: zostaje litera */ }
  return {
    primary: `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64`,
    fallback: typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.getURL
      ? chrome.runtime.getURL("/_favicon/") + "?pageUrl=" + encodeURIComponent(url) + "&size=64" : "",
  };
}

let dragFrom = null, editIdx = null, undo = null;
function renderLinks() {
  const box = $("links");
  box.innerHTML = "";
  links.forEach((l, i) => {
    const a = document.createElement("a");
    a.className = "link";
    a.href = l.url;
    a.title = l.url;
    a.draggable = true;
    a.innerHTML = `<img alt="" draggable="false"><span></span>` +
      `<div class="link-tools"><button class="ed" type="button" title="Edytuj">✎</button><button class="del" type="button" title="Usuń">✕</button></div>`;
    const img = a.querySelector("img"), ic = iconFor(l.url);
    img.src = ic.primary;
    img.onerror = () => { img.onerror = null; if (ic.fallback) img.src = ic.fallback; };
    a.querySelector("span").textContent = l.name;
    a.querySelector(".ed").onclick = (e) => { e.preventDefault(); e.stopPropagation(); openLinkDlg(i); };
    a.querySelector(".del").onclick = (e) => { e.preventDefault(); e.stopPropagation(); removeLink(i); };
    // przeciąganie zmienia kolejność
    a.addEventListener("dragstart", (e) => { dragFrom = i; a.classList.add("dragging"); e.dataTransfer.effectAllowed = "move"; });
    a.addEventListener("dragend", () => { dragFrom = null; a.classList.remove("dragging"); box.querySelectorAll(".drop").forEach((x) => x.classList.remove("drop")); });
    a.addEventListener("dragover", (e) => { if (dragFrom === null || dragFrom === i) return; e.preventDefault(); a.classList.add("drop"); });
    a.addEventListener("dragleave", () => a.classList.remove("drop"));
    a.addEventListener("drop", (e) => {
      e.preventDefault();
      if (dragFrom === null || dragFrom === i) return;
      const [m] = links.splice(dragFrom, 1);
      links.splice(i, 0, m);
      saveLinks(); renderLinks();
    });
    box.appendChild(a);
  });
  const add = document.createElement("button");
  add.type = "button";
  add.className = "link add";
  add.title = "Dodaj skrót";
  add.textContent = "+";
  add.onclick = () => openLinkDlg(null);
  box.appendChild(add);
}
renderLinks();

function removeLink(i) {
  const [removed] = links.splice(i, 1);
  saveLinks(); renderLinks();
  undo = { link: removed, at: i };
  toast(`Usunięto „${removed.name}”`, "Cofnij", () => {
    if (!undo) return;
    links.splice(Math.min(undo.at, links.length), 0, undo.link);
    undo = null; saveLinks(); renderLinks();
  });
}

let toastTimer = null;
function toast(text, actionLabel, action) {
  let t = $("toast");
  if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
  t.innerHTML = `<span></span>` + (actionLabel ? `<button type="button"></button>` : "");
  t.querySelector("span").textContent = text;
  if (actionLabel) { const b = t.querySelector("button"); b.textContent = actionLabel; b.onclick = () => { action(); t.classList.remove("on"); }; }
  t.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("on"), actionLabel ? 6000 : 3000); // z „Cofnij” dłużej, sama informacja krócej
}

function openLinkDlg(i) {
  editIdx = i;
  const l = i === null ? { name: "", url: "" } : links[i];
  $("dlgTitle").textContent = i === null ? "Dodaj skrót" : "Edytuj skrót";
  $("dlgOk").textContent = i === null ? "Dodaj" : "Zapisz";
  $("lname").value = l.name;
  $("lurl").value = l.url;
  $("dlg").showModal();
  (i === null ? $("lurl") : $("lname")).focus();
}
// sama nazwa domeny jako domyślna nazwa skrótu
$("lurl").addEventListener("change", () => {
  if ($("lname").value.trim()) return;
  try {
    const h = new URL(/^https?:\/\//.test($("lurl").value) ? $("lurl").value : "https://" + $("lurl").value).hostname.replace(/^www\./, "");
    const base = h.split(".").slice(-2, -1)[0] || h;
    $("lname").value = base.charAt(0).toUpperCase() + base.slice(1);
  } catch { /* zły adres: użytkownik wpisze nazwę */ }
});
$("dlg").addEventListener("close", (e) => {
  const name = $("lname").value.trim();
  let u = $("lurl").value.trim();
  if (e.target.returnValue === "ok" && name && u) {
    if (!/^https?:\/\//.test(u)) u = "https://" + u;
    try {
      new URL(u);
      if (editIdx === null) links.push({ name, url: u }); else links[editIdx] = { name, url: u };
      saveLinks(); renderLinks();
    } catch { toast("Nieprawidłowy adres: " + u); }
  }
  $("lname").value = $("lurl").value = "";
  editIdx = null;
});

// ---------- Sparky: zadania (migawka z web-aplikacji, tylko do odczytu) ----------
const SPARKY_URL = "https://mysparky-os.vercel.app";

// scheduled_time w bazie to pełny znacznik czasu; pokazujemy godzinę w Warszawie
const hhmm = (v) => (!v ? null : /^\d\d:\d\d/.test(v) ? v.slice(0, 5)
  : new Date(v).toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Warsaw" }));

function buildState(tasks) {
  const today = todayKey();
  const rank = (t) => (t.due_date == null ? 3 : t.due_date < today ? 0 : t.due_date === today ? 1 : 2);
  const sorted = tasks
    .map((t) => ({
      id: t.id, title: t.title, due: t.due_date, time: hhmm(t.scheduled_time),
      important: t.is_important || t.priority === "high" || t.priority === "urgent",
    }))
    .sort((a, b) => rank(a) - rank(b) || String(a.due ?? "").localeCompare(String(b.due ?? "")));
  return {
    today, tasks: sorted,
    counts: { open: sorted.length, overdue: sorted.filter((t) => t.due && t.due < today).length },
  };
}

function dueLabel(t, today) {
  if (!t.due) return "";
  const [y, m, d] = t.due.split("-").map(Number);
  const due = new Date(y, m - 1, d), base = new Date(today + "T00:00:00");
  const days = Math.round((due - base) / 86400000);
  const time = t.time ? " " + t.time.slice(0, 5) : "";
  if (days < 0) return days === -1 ? "wczoraj" : `${-days} dni temu`;
  if (days === 0) return t.time ? t.time.slice(0, 5) : "dziś";
  if (days === 1) return "jutro" + time;
  if (days < 7) return WD[due.getDay()] + time;
  // daleki termin: „31 maja”, z rokiem, gdy to nie ten rok
  return `${d} ${MONTH_WORDS[m - 1][0]}` + (y !== base.getFullYear() ? ` ’${String(y).slice(2)}` : "");
}

// Najważniejsze dziś = Pięć zwycięstw z dzisiejszego dnia w Sparky (fallback: góra otwartych zadań)
const CATS = { cialo: "Ciało", duch: "Duch", konto: "Konto" };
let lastWins = null;

// Akcje zapisujące (zwycięstwa, zadania): zlecenie trafia do skryptu na stronie Sparky (ma sesję),
// który stosuje te same reguły co aplikacja. Kolejka, żeby szybkie kliknięcia się nie nadpisywały.
let actionQueue = Promise.resolve();
function sparkyAction(payload) {
  const run = () => new Promise((resolve) => {
    const id = String(Date.now()) + Math.random().toString(36).slice(2, 6);
    let finished = false, timer = null;
    const onRes = (ch, area) => {
      const r = area === "local" && ch.sparkyActionResult && ch.sparkyActionResult.newValue;
      if (r && r.id === id) finish(r.ok, r.error);
    };
    const finish = (ok, error) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      chrome.storage.onChanged.removeListener(onRes);
      // stary skrypt na stronie Sparky nie zna nowych akcji
      resolve({ ok, error: /nieznana akcja/.test(error) ? "przeładuj rozszerzenie i odśwież Sparky" : error });
    };
    chrome.storage.onChanged.addListener(onRes);
    timer = setTimeout(() => finish(false, "brak odpowiedzi ze Sparky (przeładuj rozszerzenie)"), 25000);
    bridge();
    chrome.storage.local.set({ sparkyAction: { ...payload, id, at: Date.now() } });
  });
  const p = actionQueue.then(run);
  actionQueue = p.catch(() => {});
  return p;
}

async function toggleWin(w, row) {
  const done = !w.done;
  row.classList.toggle("is-done", done);
  row.classList.add("saving");
  $("focusHint").textContent = "";
  const r = await sparkyAction({ kind: "win", taskId: w.id, dayId: lastWins.dayId, done });
  row.classList.remove("saving");
  if (!r.ok) { row.classList.toggle("is-done", !done); $("focusHint").textContent = "Nie udało się zapisać: " + r.error; }
}

function renderFocus() {
  renderBrief();
  const list = $("focusList"), hint = $("focusHint");
  const todayWins = lastWins && lastWins.date === todayKey() ? lastWins.wins : [];
  list.innerHTML = "";
  hint.textContent = "";
  $("focusSegs").innerHTML = todayWins.map((_, i) => `<i class="${i < todayWins.filter((w) => w.done).length ? "on" : ""}"></i>`).join("");
  if (!todayWins.length) {
    // brak planu na dziś: jedno zdanie i droga do Sparky (albo stan synchronizacji, jeśli to ona nie działa)
    $("focusMeta").textContent = "";
    list.classList.remove("all-done");
    hint.textContent = "Brak planu na dziś.";
    if (typeof chrome !== "undefined" && chrome.storage) {
      chrome.storage.local.get("sparkySyncStatus").then((r) => {
        const st = r.sparkySyncStatus;
        if (st && !/^ok/.test(st.status)) hint.textContent = "Pięć zwycięstw: " + st.status;
      });
    }
    return;
  }
  const done = todayWins.filter((w) => w.done).length;
  const allDone = done === todayWins.length;
  $("focusMeta").textContent = `${done}/${todayWins.length}` + (allDone ? " · dzień wygrany" : "");
  list.classList.toggle("all-done", allDone);
  todayWins.forEach((w, i) => {
    const linked = Boolean(w.project_id || w.target_value || w.checkpoint_id);
    const row = document.createElement("div");
    row.className = "f-item" + (w.done ? " is-done" : "");
    row.style.setProperty("--i", i);
    row.innerHTML = `<button class="chk" type="button"></button><span class="t"></span><span class="cat"></span><span class="d"></span>`;
    const chk = row.querySelector(".chk");
    chk.textContent = w.done ? "✓" : "";
    chk.title = linked ? "To zadanie jest powiązane z KPI lub checkpointem. Otwórz Sparky, żeby je odhaczyć." : (w.done ? "Cofnij" : "Zrobione");
    chk.onclick = () => (linked ? window.open(SPARKY_URL + "/dzis", "_blank") : toggleWin(w, row));
    row.querySelector(".t").textContent = w.title;
    row.querySelector(".cat").textContent = CATS[w.category] || "";
    row.querySelector(".d").textContent = w.done && w.completed_at
      ? new Date(w.completed_at).toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" }) : "";
    list.appendChild(row);
  });
  // celebracja raz dziennie: krótka fala po liście, bez konfetti
  if (allDone && localStorage.getItem("celebrated") !== todayKey()) {
    localStorage.setItem("celebrated", todayKey());
    list.classList.remove("celebrate");
    void list.offsetWidth;
    list.classList.add("celebrate");
    setTimeout(() => list.classList.remove("celebrate"), 1600);
  }
}

// Zadania: pełna lista otwartych, odhaczanie z cofnięciem, szybkie dodawanie.
// hidden = odhaczone tu, zanim przyjdzie świeża migawka; adding = dodane, jeszcze niezapisane.
const hiddenTasks = new Set();
let addingTasks = [];
let lastTaskSnap = null;
const GROUPS = [["over", "Zaległe"], ["today", "Dziś"], ["soon", "Wkrótce"], ["later", "Później"], ["none", "Bez terminu"]];
const groupOf = (t, today) => {
  if (!t.due) return "none";
  if (t.due < today) return "over";
  if (t.due === today) return "today";
  return (new Date(t.due) - new Date(today)) / 86400000 <= 14 ? "soon" : "later";
};

let taskFilter = "";                       // id sekcji; "" = wszystkie
const folds = new Map();                   // „Później” / „Zrobione dziś”: wybór użytkownika; brak = rozwiń, jeśli się mieści
const overrides = new Map();               // id -> pola zmienione tutaj, których migawka jeszcze nie ma
const reopening = new Set();               // cofane z „Zrobione dziś”
let pickerOpen = false;                    // przy otwartym kalendarzu nie przebudowujemy listy
let renderedDay = "";
const SHORT_SECTIONS = { "stan konta": "Konto", "stan ciała": "Ciało", "stan ducha": "Duch" };
const shortSection = (name) => SHORT_SECTIONS[name.toLowerCase()] || name;
const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return ymdOf(d); };

// „Teraz”: zadanie z włączonym licznikiem, a bez niego zaległe i dzisiejsze przed resztą, najpierw ważne.
const urgency = (t, today) => (t.due && t.due <= today ? 0 : t.due ? 2 : 3) - (t.due && t.due <= today && t.important ? 1 : 0);
function pickNow(tasks, today) {
  const timer = focusTimer();
  return (timer && tasks.find((t) => t.id === timer.id)) || [...tasks].sort((a, b) => urgency(a, today) - urgency(b, today))[0];
}

function renderTasks(snap) {
  if (snap !== undefined) lastTaskSnap = snap;
  snap = lastTaskSnap;
  const body = $("tasksBody"), chips = $("taskChips");
  if (pickerOpen || body.querySelector(".task.editing")) return; // nie wyrywamy pola spod rąk; odświeży się po zamknięciu
  renderedDay = todayKey();
  renderBrief();
  // przebudowa listy nie może przewijać jej na górę ani gubić fokusu klawiatury
  const scroll = body.scrollTop, focused = body.contains(document.activeElement) ? document.activeElement : null;
  const focusKey = focused && focused.closest("[data-id]") ? { id: focused.closest("[data-id]").dataset.id, label: focused.getAttribute("aria-label") } : null;
  if (!snap) {
    chips.innerHTML = "";
    body.innerHTML = `<div class="empty">Łączę się z zadaniami Sparky…<br><small id="syncDiag"></small></div>`;
    if (typeof chrome !== "undefined" && chrome.storage) {
      chrome.storage.local.get("sparkySyncStatus").then((r) => {
        const st = r.sparkySyncStatus, el = $("syncDiag");
        if (el && st && !/^ok/.test(st.status)) el.innerHTML = esc(st.status) + ` · <a href="${SPARKY_URL}/todo" style="color:#c4b5fd">otwórz Sparky</a>`;
      });
    }
    return;
  }
  const tasks = snap.tasks.map((t) => (overrides.has(t.id) ? { ...t, ...overrides.get(t.id) } : t));
  const open = tasks.filter((t) => !hiddenTasks.has(t.id));
  const sections = snap.sections || [];
  if (taskFilter && !sections.some((x) => x.id === taskFilter)) taskFilter = "";
  const chip = (id, label, n) => `<button type="button" class="chip${taskFilter === id ? " on" : ""}" data-filter="${esc(id)}" aria-pressed="${taskFilter === id}">${esc(label)}${n ? ` <b>${n}</b>` : ""}</button>`;
  chips.innerHTML = sections.length ? chip("", "Wszystkie", 0) + sections.map((x) => chip(x.id, shortSection(x.name), open.filter((t) => t.section_id === x.id).length)).join("") : "";

  const filterName = taskFilter ? sections.find((x) => x.id === taskFilter).name : "";
  const pending = addingTasks.filter((p) => !snap.tasks.some((t) => t.id === p.newId) && (!filterName || p.section === filterName));
  const mins = Math.round((Date.now() - snap.at) / 60000);
  const ago = mins < 2 ? "" : mins < 60 ? ` · ${mins} min temu` : ` · ${Math.round(mins / 60)} godz. temu`;
  // synchronizacja pobiera najwyżej 200 zadań
  $("tasksMeta").textContent = `${snap.tasks.length >= 200 ? "200+" : open.length + pending.length} otwartych` + ago;

  const s = buildState(taskFilter ? open.filter((t) => t.section_id === taskFilter) : open);
  const raw = new Map(tasks.map((t) => [t.id, t]));
  const full = (t) => { const r = raw.get(t.id); return { ...t, raw: r, linked: Boolean(r.project_id), recurring: Boolean(r.recurrence), section: taskFilter ? "" : (sections.find((x) => x.id === r.section_id) || {}).name }; };
  body.innerHTML = "";
  if (mins >= 5) staleNote(body);
  pending.forEach((p) => body.appendChild(taskRow({ title: p.title, important: p.important, due: p.due, time: p.time }, s.today, true)));

  const timer = focusTimer();
  const now = pickNow(s.tasks, s.today);
  if (now) body.appendChild(nowCard(full(now), s.today, Boolean(timer && timer.id === now.id) || urgency(now, s.today) < 2));
  const rest = s.tasks.filter((t) => t !== now);
  const overdue = s.tasks.filter((t) => t.due && t.due < s.today);
  if (!s.tasks.length && !pending.length) body.insertAdjacentHTML("beforeend", `<div class="empty">${taskFilter ? "Nic w tej sekcji." : "Pusto. Nic nie czeka."}</div>`);

  const addGroup = (label, list, cls, action) => {
    const head = document.createElement("div");
    head.className = "day " + cls;
    head.textContent = label;
    if (action) head.appendChild(action);
    body.appendChild(head);
    list.forEach((t) => body.appendChild(taskRow(full(t), s.today, false)));
  };
  for (const [g, label] of GROUPS) {
    const list = rest.filter((t) => groupOf(t, s.today) === g);
    if (!list.length || g === "later") continue;
    let all = null;
    if (g === "over" && overdue.length > 1) {
      // razem z tym z karty „Teraz”
      all = actionButton(`wszystkie ${overdue.length} na dziś`, "Przenieś wszystkie zaległe na dziś", () => reschedule(overdue.map(full), s.today));
    }
    addGroup(g === "over" ? `${label} ${list.length}` : label, list, g === "over" ? "over" : "", all);
  }

  const fold = (key, label, count, rows) => {
    if (!count) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "fold";
    btn.dataset.id = "fold-" + key;
    body.appendChild(btn);
    let isOpen = folds.get(key) ?? true;
    const added = isOpen ? rows().map((row) => body.appendChild(row)) : [];
    // bez wyboru użytkownika rozwijamy tylko wtedy, gdy nie wymusi to przewijania
    if (isOpen && !folds.has(key) && body.scrollHeight > body.clientHeight + 1) { added.forEach((row) => row.remove()); isOpen = false; }
    btn.setAttribute("aria-expanded", isOpen);
    btn.setAttribute("aria-label", `${label} ${count}`);
    btn.textContent = `${isOpen ? "▾" : "▸"} ${label} ${count}`;
    btn.onclick = () => { folds.set(key, !isOpen); renderTasks(); };
  };
  const later = rest.filter((t) => groupOf(t, s.today) === "later");
  fold("later", "Później", later.length, () => later.map((t) => taskRow(full(t), s.today, false)));
  const done = (snap.done || []).filter((t) => (!taskFilter || t.section_id === taskFilter) && !open.some((o) => o.id === t.id));
  fold("done", "Zrobione dziś", done.length, () => done.map(doneRow));

  body.scrollTop = scroll;
  if (focusKey) {
    const host = body.querySelector(`[data-id="${CSS.escape(focusKey.id)}"]`);
    const el = host && (host.matches("button") ? host : [...host.querySelectorAll("button, [tabindex]")].find((x) => x.getAttribute("aria-label") === focusKey.label));
    if (el) el.focus({ preventScroll: true });
  }
}
// migawka starsza niż 5 minut: powiedz dlaczego, zamiast po cichu pokazywać stare dane
function staleNote(body) {
  const note = document.createElement("div");
  note.className = "stale";
  note.hidden = true;
  body.appendChild(note);
  if (typeof chrome === "undefined" || !chrome.storage) return;
  chrome.storage.local.get("sparkySyncStatus").then((r) => {
    const st = r.sparkySyncStatus;
    if (!st || /^ok/.test(st.status)) return;
    note.textContent = "Nie synchronizuje: " + st.status;
    note.hidden = false;
  });
}
function closePicker() {
  if (!pickerOpen) return;
  pickerOpen = false;
  renderTasks();
}
// kalendarz natywny nie zgłasza zamknięcia; pierwsze kliknięcie lub klawisz na stronie znaczy, że już go nie ma
document.addEventListener("pointerdown", () => setTimeout(closePicker, 0), true);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closePicker(); }, true);
// gdy karta zmieni wysokość (okno, wczytany nagłówek), od nowa decydujemy, co się mieści
let tasksHeight = 0;
new ResizeObserver(([e]) => {
  const height = Math.round(e.target.getBoundingClientRect().height);
  if (height !== tasksHeight) { tasksHeight = height; if (lastTaskSnap) renderTasks(); }
}).observe($("tasksBody"));
// po północy „dziś” i „zaległe” znaczą co innego
function refreshDay() {
  if (renderedDay && renderedDay !== todayKey()) { renderTasks(); renderFocus(); renderAgenda(); }
}
setInterval(refreshDay, 30000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) { refreshDay(); renderTasks(); } });
$("taskChips").addEventListener("click", (e) => {
  const b = e.target.closest(".chip");
  if (!b) return;
  taskFilter = b.dataset.filter;
  renderTasks();
});

function actionButton(label, title, onClick, cls = "act") {
  const b = document.createElement("button");
  b.type = "button";
  b.className = cls;
  b.textContent = label;
  b.title = title;
  b.setAttribute("aria-label", title);
  b.onclick = onClick;
  return b;
}

// Przełożenie jednym kliknięciem (godzina zostaje). Każda zmiana terminu trafia do historii przełożeń w bazie.
async function reschedule(list, due) {
  const moved = list.filter((t) => t.raw && t.raw.due_date !== due);
  if (!moved.length) return;
  const before = moved.map((t) => ({ id: t.id, due: t.raw.due_date || null, time: hhmm(t.raw.scheduled_time) }));
  const send = async (items) => {
    items.forEach((x) => overrides.set(x.id, { due_date: x.due, scheduled_time: x.time }));
    renderTasks();
    const r = await sparkyAction(items.length === 1
      ? { kind: "todoUpdate", todoId: items[0].id, due: items[0].due, time: items[0].time }
      : { kind: "todoReschedule", items });
    items.forEach((x) => overrides.delete(x.id));
    renderTasks();
    return r;
  };
  const withTime = (x, to) => ({ id: x.id, due: to, time: to && x.time ? x.time + ":00" : null });
  const r = await send(before.map((x) => withTime(x, due)));
  if (!r.ok) { toast("Nie udało się przełożyć: " + r.error); return; }
  const label = due === todayKey() ? "na dziś" : due === addDays(1) ? "na jutro" : "na " + dueLabel({ due }, todayKey());
  toast(moved.length === 1 ? `Przełożone ${label}: ${moved[0].title}` : `Przełożone ${label}: ${moved.length}`, "Cofnij", async () => {
    const u = await send(before.map((x) => withTime(x, x.due)));
    if (!u.ok) toast("Nie udało się cofnąć: " + u.error);
  });
}

// ukryte pole daty: przycisk otwiera natywny kalendarz
function dateButton(t, label, title) {
  const wrap = document.createElement("span");
  wrap.className = "pickwrap";
  const input = document.createElement("input");
  input.type = "date";
  input.className = "pick";
  input.tabIndex = -1;
  input.setAttribute("aria-hidden", "true");
  input.value = t.raw.due_date || "";
  input.min = todayKey();
  // przy wpisywaniu roku z klawiatury pole zgłasza daty typu 0002-12-10, więc przyjmujemy tylko od dziś
  input.onchange = () => { if (input.value >= todayKey()) { pickerOpen = false; reschedule([t], input.value); } };
  wrap.append(input, actionButton(label, title, () => {
    if (!input.showPicker) { input.focus(); return; }
    input.showPicker();
    setTimeout(() => { pickerOpen = true; }, 0);
  }));
  return wrap;
}

const complete = (t, row) => (t.linked ? window.open(SPARKY_URL + "/todo", "_blank") : completeTask(t, row));
function bindTitle(t, row) {
  const title = row.querySelector(".t");
  title.textContent = t.title;
  title.title = t.raw ? "Kliknij, żeby edytować: " + t.title : t.title;
  if (!t.raw) return;
  const open = () => editTask(t, row);
  title.addEventListener("click", open);
  title.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
}

// licznik 25 minut przy zadaniu „Teraz”; stan w localStorage, więc przeżywa kolejne nowe karty
const FOCUS_MS = 25 * 60 * 1000;
const focusTimer = () => { try { return JSON.parse(localStorage.getItem("focusTimer")); } catch { return null; } };
const clearTimer = (id) => { const f = focusTimer(); if (f && f.id === id) { localStorage.removeItem("focusTimer"); document.title = PAGE_TITLE; } };
const PAGE_TITLE = document.title;
let announced = 0;
function timerLabel(id) {
  const f = focusTimer();
  if (!f || f.id !== id) return "25 min";
  const left = Math.max(0, Math.round((f.until - Date.now()) / 1000));
  return left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")} · stop` : "Czas minął ✓";
}
setInterval(() => {
  const el = document.querySelector("[data-timer]"), f = focusTimer();
  if (el) el.textContent = timerLabel(el.dataset.timer);
  if (f && f.until <= Date.now() && announced !== f.until) {
    announced = f.until;
    document.title = "⏰ Czas minął";
    toast("25 minut minęło");
  }
}, 1000);

function nowCard(t, today, isNow) {
  const box = document.createElement("div");
  box.className = "task now" + (t.due && t.due < today ? " over" : "") + (t.important ? " star" : "");
  box.dataset.id = t.id;
  box.innerHTML = `<div class="now-head"><span>${isNow ? "Teraz" : "Następne"}</span><span class="d"></span></div><span class="t" tabindex="0" role="button"></span><div class="now-actions"></div>`;
  bindTitle(t, box);
  box.querySelector(".d").textContent = [t.section && shortSection(t.section), dueLabel(t, today)].filter(Boolean).join(" · ");
  const bar = box.querySelector(".now-actions");
  const timer = actionButton(timerLabel(t.id), "Licznik 25 minut", () => {
    const f = focusTimer();
    if (f && f.id === t.id) clearTimer(t.id);
    else localStorage.setItem("focusTimer", JSON.stringify({ id: t.id, until: Date.now() + FOCUS_MS }));
    timer.textContent = timerLabel(t.id);
  }, "btn");
  timer.dataset.timer = t.id;
  bar.append(actionButton(t.linked ? "Otwórz w Sparky" : "Zrobione", "Oznacz jako zrobione: " + t.title, () => complete(t, box), "btn primary"), timer);
  if (t.due !== today) bar.append(actionButton("Dziś", "Przełóż na dziś", () => reschedule([t], today), "btn"));
  if (t.due !== addDays(1)) bar.append(actionButton("Jutro", "Przełóż na jutro", () => reschedule([t], addDays(1)), "btn"));
  bar.append(dateButton(t, "Termin", "Wybierz termin"), actionButton("✕", "Odpuść zadanie (z cofnięciem)", () => dropTask(t), "btn"));
  return box;
}

function taskRow(t, today, saving) {
  const row = document.createElement("div");
  row.className = "task" + (t.due && t.due < today ? " over" : "") + (t.important ? " star" : "") + (saving ? " saving" : "");
  row.innerHTML = `<button class="chk" type="button"></button><span class="t" tabindex="0" role="button"></span><span class="tag"></span><span class="d"></span><span class="acts"></span>`;
  if (t.id) row.dataset.id = t.id;
  const chk = row.querySelector(".chk");
  chk.disabled = saving;
  chk.title = t.linked ? "Zadanie powiązane z projektem: odhacz w Sparky, żeby policzyło się KPI" : "Zrobione";
  chk.setAttribute("aria-label", "Oznacz jako zrobione: " + t.title);
  chk.onclick = () => complete(t, row);
  bindTitle(t, row);
  row.querySelector(".tag").textContent = t.section ? shortSection(t.section) : "";
  row.querySelector(".d").textContent = (t.recurring ? "↻ " : "") + dueLabel(t, today);
  if (!t.raw) return row;
  const acts = row.querySelector(".acts");
  if (t.due !== today) acts.append(actionButton("dziś", "Przełóż na dziś", () => reschedule([t], today)));
  if (t.due !== addDays(1)) acts.append(actionButton("jutro", "Przełóż na jutro", () => reschedule([t], addDays(1))));
  acts.append(dateButton(t, t.due ? "data" : "daj termin", "Wybierz termin"), actionButton("✕", "Odpuść zadanie (z cofnięciem)", () => dropTask(t)));
  if (!t.due) row.classList.add("undated");
  return row;
}

function doneRow(t) {
  const row = document.createElement("div");
  row.className = "task is-done" + (reopening.has(t.id) ? " saving" : "");
  row.dataset.id = t.id;
  row.innerHTML = `<button class="chk" type="button" title="Cofnij"></button><span class="t"></span>`;
  row.querySelector(".t").textContent = t.title;
  const chk = row.querySelector(".chk");
  chk.setAttribute("aria-label", "Cofnij: " + t.title);
  chk.onclick = async () => {
    if (reopening.has(t.id)) return;
    reopening.add(t.id);
    renderTasks();
    const r = await sparkyAction({ kind: "todoStatus", todoId: t.id, done: false });
    reopening.delete(t.id);
    if (r.ok) hiddenTasks.delete(t.id);
    renderTasks();
    if (!r.ok) toast("Nie udało się cofnąć: " + r.error);
  };
  return row;
}

async function completeTask(t, row) {
  if (hiddenTasks.has(t.id)) return; // drugi klik w to samo kółko
  clearTimer(t.id);
  row.classList.add("is-done");
  hiddenTasks.add(t.id);
  setTimeout(() => { row.classList.add("leaving"); setTimeout(() => renderTasks(), 220); }, 380);
  const r = await sparkyAction({ kind: "todoStatus", todoId: t.id, done: true });
  if (!r.ok) {
    hiddenTasks.delete(t.id); renderTasks();
    toast("Nie udało się odhaczyć: " + r.error);
    return;
  }
  toast(`Zrobione: ${t.title}`, "Cofnij", async () => {
    const u = await sparkyAction({ kind: "todoStatus", todoId: t.id, done: false });
    if (u.ok) { hiddenTasks.delete(t.id); renderTasks(); } else toast("Nie udało się cofnąć: " + u.error);
  });
}

// Edycja w miejscu: pole z tytułem i tokenami (termin, godzina, !, p1…), te same reguły co przy dodawaniu.
// Zapisujemy tylko to, co się zmieniło; Enter zapisuje, Esc anuluje, kliknięcie obok zapisuje.
function editText(raw, today) {
  const parts = [raw.title];
  if (raw.due_date) {
    const [y, m, d] = raw.due_date.split("-");
    const tomorrow = new Date(today + "T00:00:00"); tomorrow.setDate(tomorrow.getDate() + 1);
    parts.push(raw.due_date === today ? "dziś" : raw.due_date === ymdOf(tomorrow) ? "jutro" : `${+d}.${m}.${y}`);
    if (raw.scheduled_time) parts.push(hhmm(raw.scheduled_time));
  }
  if (raw.priority === "urgent") parts.push("p1"); else if (raw.priority === "high") parts.push("p2"); else if (raw.priority === "low") parts.push("p4");
  if (raw.is_important && raw.priority !== "urgent") parts.push("!");
  for (const g of raw.tags || []) parts.push("#" + g);
  return parts.join(" ");
}

function editTask(t, row) {
  if (row.classList.contains("editing")) return;
  const raw = t.raw, today = todayKey();
  row.classList.add("editing");
  const sections = (lastTaskSnap && lastTaskSnap.sections) || [];
  const opt = (v, label, sel) => `<option value="${esc(v)}"${sel ? " selected" : ""}>${esc(label)}</option>`;
  const knownCat = Boolean(SPHERE_FULL[raw.category]);
  row.innerHTML = `<div class="edit"><input class="t-edit" maxlength="300" aria-label="Edytuj zadanie"><div class="qa-preview"></div>` +
    `<div class="edit-meta">` +
    (sections.length ? `<label>Sekcja<select class="e-section">${opt("", "bez sekcji", !raw.section_id)}${sections.map((x) => opt(x.id, x.name, x.id === raw.section_id)).join("")}${raw.section_id && !sections.some((x) => x.id === raw.section_id) ? opt(raw.section_id, "(inna)", true) : ""}</select></label>` : "") +
    `<label>Kategoria<select class="e-cat">${opt("", "bez kategorii", !raw.category)}${Object.entries(SPHERE_FULL).map(([k, v]) => opt(k, v, k === raw.category)).join("")}${raw.category && !knownCat ? opt(raw.category, raw.category === "study_subject" ? "przedmiot (studia)" : raw.category, true) : ""}</select></label>` +
    `</div></div>`;
  const input = row.querySelector("input"), pv = row.querySelector(".qa-preview");
  const selSection = row.querySelector(".e-section"), selCat = row.querySelector(".e-cat");
  const initial = editText(raw, today);
  input.value = initial;
  // dopóki początek to stary tytuł, czytamy tylko dopisaną końcówkę: „Egzamin pt” nie traci „pt” z tytułu
  const read = () => {
    if (!input.value.startsWith(raw.title + " ")) return parseQuickTask(input.value);
    const q = parseQuickTask("x " + input.value.slice(raw.title.length + 1));
    return { ...q, title: (raw.title + q.title.slice(1)).trim() };
  };
  const showPv = () => { const q = read(); pv.textContent = q.title ? quickPreview(q) : "tytuł nie może być pusty"; pv.hidden = !pv.textContent; };
  showPv();
  input.focus(); input.select();
  let finished = false;
  const cancel = () => { if (finished) return; finished = true; row.classList.remove("editing"); renderTasks(); };
  const save = () => {
    if (finished) return;
    const q = read();
    if (input.value === initial && selCat.value === (raw.category || "") && (!selSection || selSection.value === (raw.section_id || ""))) { cancel(); return; }
    if (!q.title) { cancel(); return; }
    finished = true;
    row.classList.remove("editing");
    const a = {}, local = {};
    if (q.title !== raw.title) { a.title = q.title; local.title = q.title; }
    const priority = q.priority || "normal", important = q.important;
    if (priority !== (raw.priority || "normal")) { a.priority = priority; local.priority = priority; }
    if (important !== Boolean(raw.is_important)) { a.important = important; local.is_important = important; }
    const oldTime = hhmm(raw.scheduled_time), newTime = q.time ? q.time.slice(0, 5) : null;
    if (q.due !== (raw.due_date || null) || newTime !== oldTime) { a.due = q.due; a.time = q.time; local.due_date = q.due; local.scheduled_time = q.time; }
    // sekcja i kategoria: słowo w tekście (#praca, studia) wygrywa z listą
    const catNew = q.category || selCat.value || null;
    if (catNew !== (raw.category || null)) { a.category = catNew; local.category = catNew; }
    const byName = q.section ? sections.find((x) => x.name.toLowerCase() === q.section.toLowerCase()) : null;
    const secNew = byName ? byName.id : selSection ? selSection.value || null : (raw.section_id || null);
    const oldTags = (raw.tags || []).join(","), newTags = q.tags.join(",");
    if (oldTags !== newTags) { a.tags = q.tags; local.tags = q.tags; }
    if (q.section && !byName) a.section = q.section;
    else if (secNew !== (raw.section_id || null)) { a.sectionId = secNew; local.section_id = secNew; }
    if (!Object.keys(a).length) { renderTasks(); return; }
    overrides.set(t.id, local);
    renderTasks();
    sparkyAction({ kind: "todoUpdate", todoId: t.id, ...a }).then((r) => {
      overrides.delete(t.id);
      renderTasks();
      if (!r.ok) toast("Nie udało się zapisać: " + r.error);
    });
  };
  input.addEventListener("input", showPv);
  row.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); save(); }
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); cancel(); }
  });
  // klik w listę wewnątrz wiersza nie zapisuje; wyjście z całego wiersza tak
  row.addEventListener("focusout", () => setTimeout(() => { if (!row.contains(document.activeElement)) save(); }, 0));
}

async function dropTask(t) {
  if (hiddenTasks.has(t.id)) return;
  clearTimer(t.id);
  hiddenTasks.add(t.id);
  renderTasks();
  const r = await sparkyAction({ kind: "todoDrop", todoId: t.id });
  if (!r.ok) { hiddenTasks.delete(t.id); renderTasks(); toast("Nie udało się odpuścić: " + r.error); return; }
  toast(`Odpuszczono: ${t.title}`, "Cofnij", async () => {
    const u = await sparkyAction({ kind: "todoDrop", todoId: t.id, undo: true });
    if (u.ok) { hiddenTasks.delete(t.id); renderTasks(); } else toast("Nie udało się cofnąć: " + u.error);
  });
}

// Szybkie dodawanie: termin i godzina z końca tekstu, w dowolnej kolejności.
// „! Kupić bilety pt 15:00”, „raport za 3 dni”, „dentysta 12.12 o 9”, „zadzwonić jutro”.
const WEEKDAYS = [
  [/^(nd|niedz|niedziela|niedziele|niedzielę)$/, 0], [/^(pn|pon|poniedziałek|poniedzialek)$/, 1],
  [/^(wt|wto|wtorek)$/, 2], [/^(śr|sr|śro|sro|środa|sroda|środę|srode)$/, 3], [/^(cz|czw|czwartek)$/, 4],
  [/^(pt|pią|pia|piątek|piatek)$/, 5], [/^(sb|sob|sobota|sobotę|sobote)$/, 6],
];
// „31 maja”, „5 stycznia”, „5 sty”: nazwy miesięcy w dopełniaczu i skróty
const MONTH_WORDS = [
  ["stycznia", "sty", "styczeń"], ["lutego", "lut", "luty"], ["marca", "mar", "marzec"], ["kwietnia", "kwi", "kwiecień"],
  ["maja", "maj"], ["czerwca", "cze", "czerwiec"], ["lipca", "lip", "lipiec"], ["sierpnia", "sie", "sierpień"],
  ["września", "wrz", "wrzesień"], ["października", "paź", "paz", "październik"], ["listopada", "lis", "listopad"], ["grudnia", "gru", "grudzień"],
];
const monthIndex = (word) => MONTH_WORDS.findIndex((ws) => ws.includes(word.toLowerCase()));
const ymdOf = (d) => d.toLocaleDateString("sv-SE");
// priorytet p1–p4 (pilne / wysokie / normalne / niskie) i sfera życia ze Sparky
const PRIORITIES = { 1: "urgent", 2: "high", 3: "normal", 4: "low" };
const PRIORITY_LABEL = { urgent: "p1 pilne", high: "p2 wysokie", normal: "p3", low: "p4 niskie" };
const SPHERES = [
  [/^(praca)$/i, "praca"], [/^(cia[łl]o|trening)$/i, "cialo_trening"], [/^(duch|refleksja)$/i, "duch_refleksja"],
  [/^(finanse)$/i, "finanse"], [/^(rodzina|relacje)$/i, "relacje_rodzina"], [/^(odpoczynek|regeneracja)$/i, "odpoczynek_regeneracja"],
];
const SPHERE_FULL = { praca: "Praca", cialo_trening: "Ciało / Trening", duch_refleksja: "Duch / Refleksja", finanse: "Finanse", relacje_rodzina: "Relacje / Rodzina", odpoczynek_regeneracja: "Odpoczynek / Regeneracja" };
const SPHERE_LABEL = { praca: "praca", cialo_trening: "ciało", duch_refleksja: "duch", finanse: "finanse", relacje_rodzina: "rodzina", odpoczynek_regeneracja: "odpoczynek" };
// sekcje zadań w Sparky (nazwa sekcji w bazie): dopisanie „studia” wrzuca zadanie do „Studia”
const SECTION_TOKENS = [[/^(studia|uczelnia)$/i, "Studia"]];
// #hasztagi: znane słowa ustawiają kategorię lub sekcję, reszta trafia do tagów zadania
const foldWord = (x) => x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l");
const SPHERE_TAGS = {
  praca: ["praca", "work", "firma", "job", "biznes"],
  cialo_trening: ["cialo", "trening", "zdrowie", "sport", "fitness", "silownia", "dieta", "lekarz"],
  duch_refleksja: ["duch", "refleksja", "medytacja", "dziennik", "nauka"],
  finanse: ["finanse", "kasa", "pieniadze", "budzet", "bank", "rachunki"],
  relacje_rodzina: ["rodzina", "relacje", "przyjaciele", "znajomi", "dom"],
  odpoczynek_regeneracja: ["odpoczynek", "regeneracja", "relaks", "sen", "wakacje", "urlop"],
};
function resolveHashtag(tag, sections) {
  const t = foldWord(tag);
  for (const [cat, words] of Object.entries(SPHERE_TAGS)) if (words.includes(t)) return { category: cat };
  const list = sections.length ? sections.map((x) => x.name) : ["Studia"];
  for (const name of list) {
    const words = foldWord(name).split(/[^a-z0-9]+/).filter((w) => w && w !== "stan");
    if (words.some((w) => w === t || (t.length >= 4 && w.length >= 4 && w.slice(0, 4) === t.slice(0, 4)))) return { section: name };
  }
  if (t === "uczelnia") return { section: list.find((n) => foldWord(n) === "studia") || "Studia" };
  return { tag: tag.toLowerCase() };
}
// „testy na studia”, „czas na gry i odpoczynek”: po przyimku lub spójniku ostatnie słowo należy do zdania
const partOfSentence = (title) => /(^|\s)(na|i|o|w|we|z|ze|do|od|po|dla|przed|lub|oraz|a)\s+\S+$/i.test(title);
function parseQuickTask(text) {
  let title = text.trim(), important = false, due = null, time = null, priority = null, category = null, section = null;
  const tags = [];
  const sectionList = (lastTaskSnap && lastTaskSnap.sections) || [];
  title = title.replace(/(^|\s)[#@]([\p{L}\d_-]{2,40})/gu, (all, pre, tag) => {
    const r = resolveHashtag(tag, sectionList);
    if (r.category && !category) category = r.category;
    else if (r.section && !section) section = r.section;
    else if (r.tag && !tags.includes(r.tag) && tags.length < 8) tags.push(r.tag);
    return pre;
  }).replace(/\s{2,}/g, " ").trim();
  if (/^!\s*|\s*!$/.test(title)) { important = true; title = title.replace(/^!\s*|\s*!$/g, "").trim(); }
  const base = new Date(); base.setHours(0, 0, 0, 0);
  const plus = (n) => { const d = new Date(base); d.setDate(d.getDate() + n); return ymdOf(d); };
  for (let guard = 0; guard < 8; guard++) {
    let m;
    // godzina: „15:00” albo „o 15.30” (sama kropka bez „o” to data, np. 12.12)
    if (!time && (m = title.match(/\s+(?:o\s+)?(\d{1,2}):(\d{2})$/i) || title.match(/\s+o\s+(\d{1,2})\.(\d{2})$/i)) && +m[1] < 24 && +m[2] < 60) {
      time = `${m[1].padStart(2, "0")}:${m[2]}`;
    } else if (!time && (m = title.match(/\s+o\s+(\d{1,2})$/i)) && +m[1] < 24) {
      time = `${m[1].padStart(2, "0")}:00`;
    } else if (!due && (m = title.match(/\s+(dzi[sś]|dzisiaj|jutro|pojutrze)$/i))) {
      due = plus(/^po/i.test(m[1]) ? 2 : /^j/i.test(m[1]) ? 1 : 0);
    } else if (!due && (m = title.match(/\s+za\s+(\d{1,3}|tydzień|tydzien)\s*(dni|dzień|dzien|tyg\.?|tygodnie|tygodni)?$/i))) {
      const n = /^\d/.test(m[1]) ? +m[1] : 1;
      due = plus(/^t/i.test(m[1]) || /^tyg/i.test(m[2] || "") ? n * 7 : n);
    } else if (!due && (m = title.match(/\s+(\d{1,2})\s+([a-ząćęłńóśźż]{3,12})(?:\s+(\d{4}))?$/i)) && monthIndex(m[2]) >= 0 && +m[1] >= 1 && +m[1] <= 31) {
      const mo = monthIndex(m[2]);
      let d = new Date(m[3] ? +m[3] : base.getFullYear(), mo, +m[1]);
      if (!m[3] && d < base) d = new Date(base.getFullYear() + 1, mo, +m[1]);
      if (d.getDate() !== +m[1]) break; // „31 kwietnia” zostaje w tytule zamiast stać się 1 maja
      due = ymdOf(d);
    } else if (!due && (m = title.match(/\s+(\d{1,2})\.(\d{1,2})(?:\.(\d{4}))?$/)) && +m[2] >= 1 && +m[2] <= 12) {
      let d = new Date(m[3] ? +m[3] : base.getFullYear(), +m[2] - 1, +m[1]);
      if (!m[3] && d < base) d = new Date(base.getFullYear() + 1, +m[2] - 1, +m[1]);
      if (d.getDate() !== +m[1]) break;
      due = ymdOf(d);
    } else if (!due && (m = title.match(/\s+(\S+)$/)) && WEEKDAYS.some(([re]) => re.test(m[1].toLowerCase()))) {
      const wd = WEEKDAYS.find(([re]) => re.test(m[1].toLowerCase()))[1];
      due = plus((wd - base.getDay() + 7) % 7);
    } else if (!priority && (m = title.match(/\s+p([1-4])$/i))) {
      priority = PRIORITIES[m[1]];
      if (priority === "urgent") important = true;
    } else if (!section && !partOfSentence(title) && (m = title.match(/\s+[#@]?(\S+)$/)) && SECTION_TOKENS.some(([re]) => re.test(m[1]))) {
      section = SECTION_TOKENS.find(([re]) => re.test(m[1]))[1];
    } else if (!category && !partOfSentence(title) && (m = title.match(/\s+[#@]?(\S+)$/)) && SPHERES.some(([re]) => re.test(m[1]))) {
      category = SPHERES.find(([re]) => re.test(m[1]))[1];
    } else break;
    const rest = title.slice(0, m.index).trim();
    // „przemyśl finanse”: samo słowo ustawia kategorię, ale nie zostawiamy tytułu z jednego urwanego słowa
    const bare = SPHERES.some(([re]) => re.test(m[1] || "")) && !/[#@]\S+$/.test(title);
    if (bare && !/\s/.test(rest)) break;
    title = rest;
  }
  if (due) title = title.replace(/\s+(na|do)$/i, ""); // „raport na pt” -> „raport”
  if (time && !due) due = plus(0);
  return { title, important, due, time: time ? time + ":00" : null, priority, category, section, tags };
}

function quickPreview(q) {
  if (!q.title || (!q.due && !q.important && !q.priority && !q.category && !q.section && !q.tags.length)) return "";
  const parts = [];
  if (q.due) parts.push("📅 " + (dueLabel({ due: q.due }, todayKey()) || "dziś") + (q.due !== todayKey() ? ` (${+q.due.slice(8)}.${q.due.slice(5, 7)})` : ""));
  if (q.time) parts.push("🕒 " + q.time.slice(0, 5));
  if (q.important) parts.push("★ ważne");
  if (q.priority) parts.push(PRIORITY_LABEL[q.priority]);
  if (q.category) parts.push("# " + SPHERE_LABEL[q.category]);
  if (q.section) parts.push("📚 " + q.section);
  if (q.tags.length) parts.push(q.tags.map((x) => "#" + x).join(" "));
  return `„${q.title}” · ` + parts.join(" · ");
}

async function addQuickTask(q, restoreInput, typed) {
  q.newId = crypto.randomUUID();
  addingTasks.push(q);
  renderTasks();
  const r = await sparkyAction({ kind: "todoAdd", ...q });
  addingTasks = addingTasks.filter((p) => p !== q);
  renderTasks();
  if (r.ok) toast(`Dodano: ${q.title}` + (q.due ? ` · ${dueLabel({ due: q.due, time: q.time }, todayKey())}` : ""));
  else {
    // wraca to, co było wpisane (z terminem), a nie sam tytuł; pisanego właśnie tekstu nie nadpisujemy
    const text = typed || (q.important ? "! " : "") + q.title;
    if (restoreInput && !restoreInput.value) { restoreInput.value = text; toast("Nie udało się dodać: " + r.error); }
    else toast("Nie udało się dodać: " + r.error, restoreInput && "Przywróć", () => { restoreInput.value = text; restoreInput.focus(); });
  }
}

$("taskInput").addEventListener("input", () => {
  const pv = quickPreview(parseQuickTask($("taskInput").value));
  $("taskPreview").textContent = pv;
  $("taskPreview").hidden = !pv;
});
$("taskAdd").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = $("taskInput");
  const typed = input.value;
  const q = parseQuickTask(typed);
  if (!q.title) return;
  // przy włączonym filtrze nowe zadanie ląduje w wybranej sekcji
  const filtered = ((lastTaskSnap && lastTaskSnap.sections) || []).find((x) => x.id === taskFilter);
  if (filtered && !q.section) q.section = filtered.name;
  input.value = "";
  $("taskPreview").hidden = true;
  addQuickTask(q, input, typed);
});
$("taskInput").addEventListener("keydown", (e) => { if (e.key === "Escape") { e.target.value = ""; $("taskPreview").hidden = true; e.target.blur(); } });

function loadTasks() {
  if (typeof chrome === "undefined" || !chrome.storage) { renderTasks(null); return; }
  chrome.storage.local.get(["sparkyTasks", "sparkyWins"]).then((r) => {
    lastWins = r.sparkyWins || null;
    renderTasks(r.sparkyTasks || null);
    renderFocus();
  });
  chrome.storage.onChanged.addListener((ch) => {
    if (ch.sparkyWins) { lastWins = ch.sparkyWins.newValue || null; renderFocus(); }
    if (ch.sparkyTasks) {
      const snap = ch.sparkyTasks.newValue || null;
      if (snap) for (const id of [...hiddenTasks]) if (!snap.tasks.some((t) => t.id === id)) hiddenTasks.delete(id);
      renderTasks(snap);
    }
  });
}

// ---------- most do Sparky ----------
// Ukryta ramka ze stroną Sparky: działa w niej sparky-sync.js z Twoją sesją, więc zadania,
// zwycięstwa i kalendarz odświeżają się bez otwartej zakładki Sparky. Najpierw lekka strona
// statyczna; gdy token wygasł, pełna aplikacja, która sama go odświeży.
const BRIDGE_LIGHT = SPARKY_URL + "/privacy.html", BRIDGE_APP = SPARKY_URL + "/dzis";
const STALE_MS = 2 * 60 * 1000;
function bridge(url) {
  let f = $("sparkyBridge");
  if (!f) {
    f = document.createElement("iframe");
    f.id = "sparkyBridge";
    f.hidden = true;
    f.setAttribute("aria-hidden", "true");
    document.body.appendChild(f);
  }
  if (url && f.src !== url) f.src = url;
  else if (!f.src) f.src = BRIDGE_LIGHT;
}
function ensureFresh() {
  if (typeof chrome === "undefined" || !chrome.storage) return;
  chrome.storage.local.get("sparkyCalendar").then((r) => {
    const at = r.sparkyCalendar ? r.sparkyCalendar.at : 0;
    if (Date.now() - at > STALE_MS) bridge();
  });
}
if (typeof chrome !== "undefined" && chrome.storage) {
  chrome.storage.onChanged.addListener((ch, area) => {
    const st = area === "local" && ch.sparkySyncStatus && ch.sparkySyncStatus.newValue;
    if (st && /^sesja/.test(st.status) && $("sparkyBridge")) bridge(BRIDGE_APP);
  });
}

const WD = ["nd", "pn", "wt", "śr", "cz", "pt", "sb"]; // krótkie, równej szerokości etykiety dni
// ---------- kalendarz Sparky (vanguard_calendar: Google + Sparky + treningi) ----------
let calSnap = null;
// Tydzień jako siedem kolumn (bloki według godzin 6–24), pod spodem plan od wybranego dnia z wolnymi przerwami.
// Domyślnie wybrany jest pierwszy dzień, w którym coś jeszcze czeka.
const DAY_FROM = 6, DAY_TO = 24;
const EVENT_COLORS = { praca: "#8ab4ff", cialo_trening: "#7ee2a0", duch_refleksja: "#9ecbff", finanse: "#ffc861", relacje_rodzina: "#c9a7ff", odpoczynek_regeneracja: "#ff9db0" };
let selectedDay = null;
function renderAgenda() {
  renderBrief();
  const body = $("agendaBody"), strip = $("weekStrip");
  if (!calSnap) {
    strip.innerHTML = "";
    body.innerHTML = `<div class="empty">Łączę się z kalendarzem Sparky…<br><small id="calDiag"></small></div>`;
    if (typeof chrome !== "undefined" && chrome.storage) {
      chrome.storage.local.get("sparkySyncStatus").then((r) => {
        const st = r.sparkySyncStatus, el = $("calDiag");
        if (!el || !st) return;
        const msg = /^ok/.test(st.status) && !/wydarzeń|kalendarz:/.test(st.status)
          ? "Stara wersja skryptu: przeładuj rozszerzenie w chrome://extensions i odśwież Sparky."
          : /^ok/.test(st.status) && !/kalendarz:/.test(st.status) ? "" : st.status;
        if (msg) el.innerHTML = esc(msg) + ` · <a href="${SPARKY_URL}/kalendarz">otwórz Sparky</a>`;
      });
    }
    return;
  }
  const now = new Date();
  const dayStart = (i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
  // całodniowe: Google daje datę, Postgres zapisuje ją jako północ UTC, więc bierzemy samą datę
  const localDay = (iso) => { const d = new Date(iso); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); };
  const events = calSnap.events.map((e) => {
    const allDay = Boolean(e.is_all_day);
    const start = allDay ? localDay(e.start_time) : new Date(e.start_time);
    const end = e.end_time ? (allDay ? localDay(e.end_time) : new Date(e.end_time)) : new Date(start.getTime() + (allDay ? 86400000 : 0));
    return { start, end, allDay, summary: e.summary || "Wydarzenie", location: e.location, color: EVENT_COLORS[e.category] || "#a99bff" };
  }).sort((a, b) => b.allDay - a.allDay || a.start - b.start);
  const days = Array.from({ length: 7 }, (_, i) => {
    const from = dayStart(i), to = dayStart(i + 1);
    return { i, from, list: events.filter((e) => e.start < to && e.end > from) };
  });
  const waiting = days.find((d) => d.list.some((e) => e.end > now));
  const sel = selectedDay ?? (waiting ? waiting.i : 0);
  const fmt = (d) => d.toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" });

  const pos = (day, d) => Math.min(100, Math.max(0, ((d - day.from) / 3600000 - DAY_FROM) / (DAY_TO - DAY_FROM) * 100));
  strip.innerHTML = days.map((d) => {
    const blocks = d.list.filter((e) => !e.allDay).map((e) => {
      const top = pos(d, e.start);
      return `<i class="${e.end <= now ? "past" : ""}" style="--c:${e.color};top:${top}%;height:${pos(d, e.end) - top}%"></i>`;
    }).join("");
    const nowLine = d.i === 0 ? `<s style="top:${pos(d, now)}%"></s>` : "";
    return `<button type="button" class="wd${d.i === sel ? " sel" : ""}" data-day="${d.i}" aria-pressed="${d.i === sel}" aria-label="${esc(d.from.toLocaleDateString("pl-PL", { weekday: "long", day: "numeric", month: "long" }))}: ${d.list.length} wydarzeń">` +
      `${WD[d.from.getDay()]}<b>${d.from.getDate()}</b><span class="lane">${blocks}${nowLine}</span></button>`;
  }).join("");

  const title = (d) => {
    const name = d.i === 0 ? "Dziś" : d.i === 1 ? "Jutro" : d.from.toLocaleDateString("pl-PL", { weekday: "long" });
    return name.charAt(0).toUpperCase() + name.slice(1) + `, ${d.from.getDate()}.${String(d.from.getMonth() + 1).padStart(2, "0")}`;
  };
  let html = "";
  for (const d of days.slice(sel)) {
    if (!d.list.length && d.i !== sel) continue;
    html += `<div class="day">${esc(title(d))}</div>`;
    if (!d.list.length) { html += `<div class="empty">Wolny dzień.</div>`; continue; }
    let busyUntil = null;
    for (const e of d.list) {
      // wolne okna (od godziny) tylko w wybranym dniu, żeby reszta listy była spokojna
      const free = d.i === sel && !e.allDay && busyUntil ? Math.floor((e.start - busyUntil) / 3600000) : 0;
      if (free >= 1) html += `<div class="gap">wolne ${free} h</div>`;
      if (!e.allDay && (!busyUntil || e.end > busyUntil)) busyUntil = e.end;
      const cls = e.end <= now ? " past" : !e.allDay && e.start <= now ? " now" : "";
      const tip = e.allDay ? e.summary : `${fmt(e.start)}–${fmt(e.end)} ${e.summary}` + (e.location ? ` · ${e.location}` : "");
      html += `<a class="ev${cls}" style="--c:${e.color}" href="${SPARKY_URL}/kalendarz" title="${esc(tip)}"><span class="h">${e.allDay ? "cały" : e.start < d.from ? "→" + fmt(e.end) : fmt(e.start)}</span><span class="bar-c"></span><span class="s">${esc(e.summary)}</span></a>`;
    }
  }
  body.innerHTML = html;

  const next = events.find((e) => !e.allDay && e.start > now && e.start < dayStart(1));
  const mins = next ? Math.round((next.start - now) / 60000) : null;
  const left = days[0].list.filter((e) => e.end > now).length;
  const mAgo = Math.round((Date.now() - calSnap.at) / 60000);
  $("agendaMeta").textContent = (next ? `za ${mins < 60 ? mins + " min" : Math.floor(mins / 60) + " h " + (mins % 60) + " min"}` : left ? `${left} dziś` : "dziś pusto") +
    (mAgo >= 10 ? ` · sprzed ${mAgo < 60 ? mAgo + " min" : Math.round(mAgo / 60) + " godz."}` : "");
}
$("weekStrip").addEventListener("click", (e) => {
  const b = e.target.closest(".wd");
  if (!b) return;
  selectedDay = Number(b.dataset.day);
  renderAgenda();
  $("agendaBody").scrollTop = 0;
});

function loadAgenda() {
  if (typeof chrome === "undefined" || !chrome.storage) { renderAgenda(); return; }
  chrome.storage.local.get("sparkyCalendar").then((r) => { calSnap = r.sparkyCalendar || null; renderAgenda(); });
  chrome.storage.onChanged.addListener((ch, area) => {
    if (area === "local" && ch.sparkyCalendar) { calSnap = ch.sparkyCalendar.newValue || null; renderAgenda(); }
  });
}

// ---------- VPS (Centrum sterowania na sparky-vps:8765, przez Tailscale) ----------
const gb = (b) => (b / 1073741824).toFixed(1);
function bar(label, pct, detail) {
  const cls = pct > 90 ? "bad" : pct > 75 ? "warn" : "";
  const width = Math.min(100, Math.max(0, pct));
  return `<div title="${esc(detail)}"><div class="lab"><span>${label}</span><b>${Math.round(pct)}%</b></div><div class="bar"><i class="${cls}" style="width:${width}%"></i></div></div>`;
}
async function loadVps() {
  const body = $("vpsBody");
  try {
    const r = await fetch(VPS_URL + "/api/live", { signal: AbortSignal.timeout(8000) });
    const j = await r.json();
    if (j.error || !j.live) throw new Error(j.error || "brak danych");
    const L = j.live, m = L.mem;
    const mp = (100 * m.used) / m.total;
    const disk = L.disks.filter((d) => d.mount === "/")[0] || L.disks[0];
    $("vpsMeta").innerHTML = `<span class="dot"></span>${esc(L.hostname)}`;
    const load = `load ${L.load.map((x) => x.toFixed(2)).join(" · ")} · ${String(L.uptime).replace("up ", "")}`;
    body.innerHTML = `<div class="vps">` +
      bar("CPU", L.cpu ?? 0, load) +
      bar("RAM", mp, `${gb(m.used)} / ${gb(m.total)} GB`) +
      (disk ? bar("Dysk", (100 * disk.used) / disk.size, `${gb(disk.used)} / ${gb(disk.size)} GB`) : "") +
      `</div>`;
  } catch {
    $("vpsMeta").innerHTML = `<span class="dot off"></span>offline`;
    body.innerHTML = `<div class="empty">Nie odpowiada. Sprawdź Tailscale.</div>`;
  }
}

// ---------- pogoda (Open-Meteo, bez klucza) ----------
const WMO = (c) =>
  c === 0 ? ["☀️", "bezchmurnie"] : c <= 2 ? ["🌤️", "częściowe zachmurzenie"] : c === 3 ? ["☁️", "pochmurno"] :
  c <= 48 ? ["🌫️", "mgła"] : c <= 57 ? ["🌦️", "mżawka"] : c <= 67 ? ["🌧️", "deszcz"] :
  c <= 77 ? ["❄️", "śnieg"] : c <= 82 ? ["🌧️", "przelotny deszcz"] : c <= 86 ? ["🌨️", "przelotny śnieg"] : ["⛈️", "burza"];

// Lokalizacja: z uprawnienia rozszerzenia (bez pytania), odświeżana co 6 h; zapas = zapisane miasto.
async function weatherPlace() {
  const cached = JSON.parse(localStorage.getItem("geoPos") || "null");
  if (cached && Date.now() - cached.at < 6 * 3600000) return cached;
  try {
    const pos = await new Promise((res, rej) => navigator.geolocation.getCurrentPosition(res, rej, { timeout: 8000, maximumAge: 3600000 }));
    const place = { lat: +pos.coords.latitude.toFixed(3), lon: +pos.coords.longitude.toFixed(3), at: Date.now() };
    localStorage.setItem("geoPos", JSON.stringify(place));
    return place;
  } catch {
    if (cached) return cached;
    let geo = JSON.parse(localStorage.getItem("geo") || "null");
    if (!geo || geo.city !== cfg.city) {
      const g = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cfg.city)}&count=1&language=pl`)).json();
      if (!g.results?.length) throw new Error("brak miasta");
      geo = { city: cfg.city, lat: g.results[0].latitude, lon: g.results[0].longitude };
      localStorage.setItem("geo", JSON.stringify(geo));
    }
    return geo;
  }
}

const isSnow = (c) => (c >= 71 && c <= 77) || c === 85 || c === 86;
const isWet = (c) => c >= 51;
// Najbliższe opady w ciągu 8 godzin (albo kiedy przestanie padać), po ludzku: „deszcz ok. 17:00”.
function precipHint(w) {
  const h = w.hourly;
  if (!h) return "";
  const nowH = new Date(); nowH.setMinutes(0, 0, 0);
  const rows = h.time.map((t, i) => ({ t: new Date(t), p: h.precipitation_probability[i] ?? 0, mm: h.precipitation[i] ?? 0, c: h.weather_code[i] }))
    .filter((r) => r.t >= nowH).slice(0, 9);
  const wet = (r) => r.mm >= 0.2 || (r.p >= 55 && isWet(r.c));
  const hh = (d) => String(d.getHours()).padStart(2, "0") + ":00";
  if (isWet(w.current.weather_code) || (rows[0] && wet(rows[0]))) {
    const stop = rows.find((r, i) => i > 0 && !wet(r));
    const kind = isSnow(w.current.weather_code) ? "🌨 śnieg" : "🌧 pada";
    return stop ? `${kind} do ok. ${hh(stop.t)}` : `${kind} jeszcze kilka godzin`;
  }
  const first = rows.find(wet);
  if (!first) return "";
  return `${isSnow(first.c) ? "🌨 śnieg" : "🌧 deszcz"} ok. ${hh(first.t)}`;
}

async function loadWeather() {
  const el = $("weather");
  try {
    let w = JSON.parse(localStorage.getItem("wx2") || "null");
    if (!w || Date.now() - w.at > 20 * 60 * 1000) {
      const g = await weatherPlace();
      const u = `https://api.open-meteo.com/v1/forecast?latitude=${g.lat}&longitude=${g.lon}` +
        `&current=temperature_2m,apparent_temperature,weather_code&daily=temperature_2m_max,temperature_2m_min` +
        `&hourly=precipitation_probability,precipitation,weather_code&forecast_hours=12&timezone=auto&forecast_days=2`;
      w = { at: Date.now(), data: await (await fetch(u)).json() };
      localStorage.setItem("wx2", JSON.stringify(w));
      localStorage.removeItem("wx");
    }
    const d = w.data, c = d.current;
    const [icon, desc] = WMO(c.weather_code);
    const rain = precipHint(d);
    // w linijce tylko temperatura i jedno hasło (deszcz, a bez niego opis); reszta po najechaniu
    el.innerHTML = `${icon} <b>${Math.round(c.temperature_2m)}°</b> ` +
      (rain ? `<span class="rain">· ${esc(rain.replace(/^\S+ /, "").replace(" do ok. ", " do "))}</span>` : `<span>${esc(desc)}</span>`);
    el.title = `${desc}, odczuwalna ${Math.round(c.apparent_temperature)}°, od ${Math.round(d.daily.temperature_2m_min[0])}° do ${Math.round(d.daily.temperature_2m_max[0])}°` +
      (rain ? ` · ${rain}` : "");
  } catch {
    el.textContent = "";
  }
}

// ---------- Oura: trzy małe ringi obok zegara ----------
const STEP_GOAL = 10000;
function ring(label, value, share, text) {
  const R = 19, C = 2 * Math.PI * R;
  const level = value == null ? "" : share >= 0.85 ? "good" : share >= 0.7 ? "ok" : "low";
  return `<span class="ring ${level}"><svg viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="${R}"/>` +
    (value == null ? "" : `<circle class="arc" cx="23" cy="23" r="${R}" stroke-dasharray="${(Math.min(1, share) * C).toFixed(1)} ${C.toFixed(1)}"/>`) +
    `</svg><b>${esc(text)}</b><small>${label}</small></span>`;
}
function renderRings(snap) {
  ouraDay = (snap && snap.day) || null;
  renderBrief();
  const el = $("rings"), d = snap && snap.day;
  el.hidden = !d;
  if (!d) return;
  const score = (label, v) => ring(label, v, (v || 0) / 100, v == null ? "–" : String(v));
  const steps = d.steps == null ? "–" : d.steps < 1000 ? String(d.steps) : (d.steps / 1000).toFixed(1).replace(".", ",") + "k";
  // stary dzień (pierścień nie zsynchronizowany) opisujemy datą, żeby nie udawał dzisiejszego
  const when = d.date === todayKey() ? "" : `${+d.date.slice(8)}.${d.date.slice(5, 7)}`;
  el.innerHTML = score("sen", d.sleep_score) + score("gotowość", d.readiness_score) + ring("kroki", d.steps, (d.steps || 0) / STEP_GOAL, steps) +
    (when ? `<em>${when}</em>` : "");
  const hours = d.total_sleep_hours == null ? null : `${Math.floor(Math.round(d.total_sleep_hours * 60) / 60)} h ${Math.round(d.total_sleep_hours * 60) % 60} min snu`;
  el.title = ["Oura " + (when || "dziś"), hours, d.hrv_avg != null && `HRV ${Math.round(d.hrv_avg)}`, d.rhr_avg != null && `tętno spocz. ${Math.round(d.rhr_avg)}`].filter(Boolean).join(" · ");
  el.setAttribute("aria-label", `${el.title}: sen ${d.sleep_score ?? "brak"}, gotowość ${d.readiness_score ?? "brak"}, kroki ${d.steps ?? "brak"}`);
}
if (typeof chrome !== "undefined" && chrome.storage) {
  chrome.storage.local.get("sparkyOura").then((r) => renderRings(r.sparkyOura));
  chrome.storage.onChanged.addListener((ch) => { if (ch.sparkyOura) renderRings(ch.sparkyOura.newValue); });
}

// ---------- odprawa: jedno–dwa zdania o tym, co teraz (zwykłe reguły, bez AI) ----------
let ouraDay = null, briefKey = "";
const short = (x, max = 42) => (x.length > max ? x.slice(0, max - 1).trimEnd() + "…" : x);
const plural = (n, one, few, many) => (n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many);
const clockTime = (d) => d.toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" });

function briefTask(today) {
  if (!lastTaskSnap) return null;
  const open = lastTaskSnap.tasks.map((t) => (overrides.has(t.id) ? { ...t, ...overrides.get(t.id) } : t)).filter((t) => !hiddenTasks.has(t.id));
  const t = pickNow(buildState(open).tasks, today);
  if (!t) return null;
  const raw = open.find((x) => x.id === t.id);
  return { ...t, raw, linked: Boolean(raw.project_id), recurring: Boolean(raw.recurrence) };
}

function briefing(now) {
  const today = todayKey(), hour = now.getHours();
  const night = hour < 5, evening = hour >= 20;
  const timed = calSnap ? calSnap.events.filter((e) => !e.is_all_day && e.end_time)
    .map((e) => ({ name: short(e.summary || "Wydarzenie", 36), start: new Date(e.start_time), end: new Date(e.end_time) }))
    .sort((a, b) => a.start - b.start) : [];
  const onDay = (i) => timed.filter((e) => ymdOf(e.start) === addDays(i));
  const current = timed.find((e) => e.start <= now && e.end > now);
  const next = onDay(0).find((e) => e.start > now);
  const task = briefTask(today);
  const wins = lastWins && lastWins.date === today ? lastWins.wins : [];
  const won = wins.filter((w) => w.done).length;
  const name = task ? `„${short(task.title)}”` : "";
  const timer = focusTimer();
  const parts = [];
  const actions = [];
  const startButton = () => actions.push({ label: "25 min", title: "Włącz licznik 25 minut: " + task.title, run: () => {
    localStorage.setItem("focusTimer", JSON.stringify({ id: task.id, until: Date.now() + FOCUS_MS }));
    renderTasks();
  } });
  const tomorrowButton = () => {
    if (task.due && task.due <= today) actions.push({ label: "Jutro", title: "Przełóż na jutro: " + task.title, run: () => reschedule([task], addDays(1)) });
  };

  if (task && timer && timer.id === task.id && timer.until > now.getTime()) {
    parts.push(`Skupienie: ${name}, jeszcze ${Math.ceil((timer.until - now) / 60000)} min.`);
    if (next && next.start < timer.until) parts.push(`Uwaga, ${clockTime(next.start)} „${next.name}”.`);
    actions.push({ label: task.linked ? "Otwórz w Sparky" : "Zrobione", title: "Zrobione: " + task.title, run: () => complete(task, document.createElement("div")) });
  } else if (current) {
    parts.push(`Trwa „${current.name}” do ${clockTime(current.end)}.`);
    if (task) parts.push(`Potem ${name}.`);
  } else if (next && next.start - now <= 30 * 60000) {
    parts.push(`Za ${Math.max(1, Math.round((next.start - now) / 60000))} min: „${next.name}”.`);
  } else if (night) {
    parts.push("Pora spać.");
    if (next) parts.push(`Start o ${clockTime(next.start)}: „${next.name}”.`);
  } else if (evening) {
    if (wins.length) parts.push(won === wins.length ? "Dzień wygrany." : `${won} z ${wins.length} zwycięstw.`);
    if (next) parts.push(`Jeszcze dziś ${clockTime(next.start)} „${next.name}”.`);
    const tomorrow = onDay(1);
    if (tomorrow.length) parts.push(`Jutro start o ${clockTime(tomorrow[0].start)}, ${tomorrow.length} ${plural(tomorrow.length, "wydarzenie", "wydarzenia", "wydarzeń")}.`);
    else if (calSnap) parts.push("Jutro nic o konkretnej godzinie.");
    if (task && task.due && task.due <= today) {
      parts.push(`${name} zrób dziś albo przełóż.`);
      startButton();
      tomorrowButton();
    }
  } else {
    const o = ouraDay && ouraDay.date === today ? ouraDay : null;
    if (o && hour < 14 && ((o.sleep_score != null && o.sleep_score < 65) || (o.readiness_score != null && o.readiness_score < 70))) {
      parts.push(`Dziś lżej (${[o.sleep_score != null && `sen ${o.sleep_score}`, o.readiness_score != null && `gotowość ${o.readiness_score}`].filter(Boolean).join(", ")}).`);
    }
    if (next) {
      const hours = Math.floor((next.start - now) / 3600000);
      parts.push(hours >= 1 ? `Do ${clockTime(next.start)} masz ${hours} h wolne.` : `O ${clockTime(next.start)} „${next.name}”.`);
    }
    if (task) {
      parts.push(task.due && task.due < today ? `Zaległe ${name}, zacznij od tego.` : task.due === today ? `Zacznij od ${name}.` : `Nic nie goni, możesz wziąć ${name}.`);
      startButton();
      tomorrowButton();
    } else if (lastTaskSnap) {
      parts.push("Zadania czyste.");
      if (wins.length && won < wins.length) parts.push(`Do wygranego dnia brakuje ${wins.length - won} z ${wins.length}.`);
    }
  }
  return { text: parts.join(" "), actions };
}

// zanim cokolwiek się zsynchronizuje (albo nie ma nic do powiedzenia), zostaje zwykłe powitanie
function greeting(h) {
  const n = cfg.name;
  return h < 5 ? `Nie śpisz jeszcze, ${n}? 🌙` : h < 12 ? `Dzień dobry, ${n} ☀️` : h < 18 ? `Cześć, ${n} 👋` : `Dobry wieczór, ${n} ✨`;
}

function renderBrief() {
  const el = $("brief"), now = new Date();
  const b = lastTaskSnap || calSnap ? briefing(now) : { text: "", actions: [] };
  const text = b.text || greeting(now.getHours());
  const key = text + "|" + b.actions.map((x) => x.title).join("|");
  // ten sam tekst i przyciski: nie przebudowujemy, żeby nie gubić fokusu
  if (key === briefKey) return;
  briefKey = key;
  el.textContent = "";
  const line = document.createElement("span");
  line.textContent = text;
  el.append(line, ...b.actions.map((x) => actionButton(x.label, x.title, x.run, "btn")));
}
setInterval(renderBrief, 15000);

// ---------- skala Hawkinsa: „gdzie teraz jestem” i jeden krok wyżej ----------
const HAWKINS = [
  [700, "Oświecenie", "Nic nie dodawaj."],
  [600, "Spokój", "Zostań w ciszy chwilę dłużej."],
  [540, "Radość", "Podziel się nią z kimś."],
  [500, "Miłość", "Zrób coś dla kogoś bez liczenia."],
  [400, "Rozum", "Zejdź z głowy do serca: za co jesteś wdzięczny?"],
  [350, "Akceptacja", "Dobry stan do decyzji. Wybierz jedną."],
  [310, "Ochota", "Wykorzystaj to: zacznij najtrudniejsze."],
  [250, "Neutralność", "Powiedz „chętnie” zamiast „może być”."],
  [200, "Odwaga", "Zrób jeden mały krok teraz."],
  [175, "Duma", "Nie musisz nic udowadniać. Obniż ważność."],
  [150, "Gniew", "Wahadło cię trzyma. Rozładuj w ruchu, nie w kłótni."],
  [125, "Pragnienie", "Puść „muszę mieć”. Zostaw samo „wybieram”."],
  [100, "Strach", "Nazwij, czego się boisz, i zrób dwuminutowy krok."],
  [75, "Żal", "Pozwól sobie to poczuć. Potem napisz do kogoś bliskiego."],
  [50, "Apatia", "Wstań, woda, dziesięć minut na dworze."],
  [30, "Wina", "Napraw, co się da. Resztę odpuść."],
  [20, "Wstyd", "Nie zostawaj z tym sam. Porozmawiaj z kimś zaufanym."],
];
function savedLevel() {
  try {
    const s = JSON.parse(localStorage.getItem("hawkins"));
    return s && s.date === todayKey() ? HAWKINS.find((x) => x[0] === s.level) || null : null;
  } catch { return null; }
}
const levelClass = (n) => (n >= 350 ? "high" : n >= 200 ? "mid" : "low");
function renderCompass() {
  const now = savedLevel(), btn = $("compassBtn");
  btn.className = "compass-btn " + (now ? levelClass(now[0]) : "");
  btn.innerHTML = now ? `<b>${now[0]}</b><span>${now[1]}</span>` : "<b>?</b><span>Gdzie teraz jesteś?</span>";
  btn.title = "Skala Hawkinsa";
  $("compassHint").textContent = now ? now[2] : "";
}
function toggleCompass(open) {
  const list = $("compassList");
  list.hidden = !open;
  $("compassBtn").setAttribute("aria-expanded", open);
  if (!open) return;
  const now = savedLevel();
  list.innerHTML = "";
  HAWKINS.forEach(([n, name]) => {
    list.appendChild(actionButton(`${n} ${name}`, `${name}, poziom ${n}`, (e) => {
      e.stopPropagation();
      localStorage.setItem("hawkins", JSON.stringify({ date: todayKey(), level: n }));
      toggleCompass(false);
      renderCompass();
      $("compassBtn").focus();
    }, "lvl " + levelClass(n) + (now && now[0] === n ? " on" : "")));
  });
}
$("compassBtn").onclick = () => toggleCompass($("compassList").hidden);
document.addEventListener("click", (e) => { if (!$("compass").contains(e.target)) toggleCompass(false); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("compassList").hidden) { toggleCompass(false); $("compassBtn").focus(); } });
renderCompass();
setInterval(renderCompass, 30000); // nowy dzień: pytamy od nowa

// ---------- ustawienia ----------
const fields = { cName: "name", cPhotoMode: "photoMode", cPhotos: "photos" };
function openCfg() {
  for (const [id, key] of Object.entries(fields)) $(id).value = cfg[key] || "";
  $("cfgDlg").showModal();
}
$("settings").onclick = openCfg;
$("cfgDlg").addEventListener("close", (e) => {
  if (e.target.returnValue !== "ok") return;
  for (const [id, key] of Object.entries(fields)) cfg[key] = $(id).value.trim();
  saveCfg();
  localStorage.removeItem("bingCache");
  location.reload();
});

// ---------- start i odświeżanie ----------
renderBrief();
loadTasks();
loadAgenda();
ensureFresh();
setInterval(ensureFresh, STALE_MS);
loadVps();
loadWeather();
setInterval(loadWeather, 20 * 60 * 1000);
setInterval(() => { if (!document.hidden) loadVps(); }, 10000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) { loadVps(); renderAgenda(); } });

// Enter w polu okna = zapisz (pierwszym przyciskiem formularza jest „Anuluj”, więc domyślnie by anulował)
document.querySelectorAll("dialog form").forEach((f) => f.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" || e.isComposing || e.target.tagName === "TEXTAREA" || e.target.tagName === "BUTTON") return;
  e.preventDefault();
  if (f.reportValidity()) f.closest("dialog").close("ok");
}));
document.addEventListener("keydown", (e) => {
  // poza polami tekstowymi: "/" wyszukiwarka, "n" nowe zadanie, "p" następne zdjęcie, "q" następny cytat
  if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || document.querySelector("dialog[open]")) return;
  if (e.key === "/") { e.preventDefault(); $("q").focus(); }
  else if (e.key === "n") { e.preventDefault(); $("taskInput").focus(); }
  else if (e.key === "p") nextPhoto();
  else if (e.key === "q") showQuote(true);
});
setInterval(renderAgenda, 60 * 1000);

// Karta z treścią poniżej krawędzi dostaje miękkie wygaszenie na dole (sygnał „jest więcej”).
function markScroll(el) {
  const more = el.scrollHeight - el.clientHeight - el.scrollTop > 4;
  el.classList.toggle("more", more);
}
document.querySelectorAll(".card-body").forEach((el) => {
  el.addEventListener("scroll", () => markScroll(el), { passive: true });
  new MutationObserver(() => markScroll(el)).observe(el, { childList: true, subtree: true });
  new ResizeObserver(() => markScroll(el)).observe(el);
}); // „teraz”, „za X min”, wyszarzanie minionych
