# Moja Karta

Rozszerzenie Chrome (MV3), które zastępuje nową kartę widokiem Sparky: zadania, kalendarz, Pięć zwycięstw, pogoda i VPS.

**Instalacja:** `chrome://extensions` → tryb dewelopera → „Załaduj rozpakowane” → ten folder. Po zmianie plików kliknij ↻ przy rozszerzeniu.

**Jak łączy się ze Sparky:** nowa karta otwiera ukrytą ramkę `mysparky-os.vercel.app`. Działa w niej `sparky-sync.js`, który używa sesji zapisanej przez aplikację, czyta `todo_items`, `daily_wins` i `vanguard_calendar` przez PostgREST (RLS) i zapisuje migawkę do `chrome.storage.local`. Zapisy (odhaczanie, dodawanie, edycja, odpuszczanie) przechodzą tą samą drogą jako akcje (`sparkyAction`). Token sesji nie opuszcza strony Sparky.

**Szybkie dodawanie i edycja:** `jutro 15:00`, `pt`, `za 3 dni`, `31 maja`, `!`, `p1`–`p4`, `#praca`, `#studia`, `#tag`. Parser to `parseQuickTask` w `app.js`.

**Uwaga o `scheduled_time`:** kolumna jest typu `timestamptz`, więc godzina jest zamieniana na czas warszawski w `warsawISO` (`sparky-sync.js`).
