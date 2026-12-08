# Active Work

Bieżący handoff; zakończone prace zachowuje Git. Otwarta kolejka i kryteria odbioru:
[BACKLOG](../../BACKLOG.md). Zasady: [AGENTS](../../AGENTS.md).

## Niezamknięty odbiór

Odbiór urządzenia/mikrofonu/offline, Fathom, zgodności nocy Oura, odpowiedzi
Oracle i Kartoteki pozostaje w [BACKLOG](../../BACKLOG.md#rob). Lokalne testy nie
potwierdzają wdrożenia ani działania na urządzeniu. Nie odtwarzać zakończonych
planów na podstawie dawnych list i liczników.

Materiały sprzedażowe i kalibracja closera czekają na dane użytkownika.
Pozostały rozwój Androida, Finansów, Healthspan i pamięci wymaga decyzji
w backlogu. Nie tworzyć drugiego webhooka Fathom.

## Plan wizualny „odslopowanie” (UI)

Źródło wzorców: badanie Appllama (≈45 ekranów, 14 aplikacji), notatki w presecie
`sparky-appllama-preset`. Jedna faza = jeden temat = jeden commit.

**Zasady z badania (stosować wszędzie):**
1. Jeden bohater na ekran (wielka liczba, pierścienie albo karta z grafiką); reszta cicha.
2. Kolor to dane, kontrolki neutralne; główny CTA może być ciemną pigułką.
3. Nagłówek sekcji leży na tle nad kartą; wiersze rozdziela cienka linia.
4. Wpis = karta: ikona w kółku, tytuł, godzina po prawej, chipy kontekstu.
5. Logowanie to arkusz z uchwytem, jedno pole główne i szeroki CTA.
6. Historia = siatka dni (kropki nastroju, kafelki nawyku), nie lista liczb.
7. Aplikacja ma jednego użytkownika: pomijamy wzorce monetyzacji i społeczne, wolno ciężkie
   media (zdjęcia, mapa, duże ilustracje) i gęste dane.
8. Wynik snu/regeneracji ma grafikę i pierścień; szczegół metryki ma szablon:
   liczba + zakres, wykres z pasmem celu, 30D/3M/6M/1R, tabela trendu 3/7/14/30/90.
9. Zgodność z KIERUNEK i PRODUCT_PRINCIPLES (ważniejsza niż wzorce z badania): cichy
   dziennik, nie coach. Bez płomieni, serii i pochwał; bez motywacyjnych cytatów jako
   elementu UI; bez push (coaching tylko na żądanie). Brak danych to „—” ze źródłem, nigdy
   zero. Karta wniosku zawsze pokazuje źródło, N, zakres dat i status inferred/confirmed.
   Nie orzekamy, że intencja/manifestacja zadziałała.
10. Atomy do wspólnego użycia: liczba/pierścień (pomiar), karta wpisu (fakt), karta wniosku,
   siatka dni (historia, neutralna), arkusz logowania. „+” = dopisz fakt (tekst, głos,
   zdjęcie, pomiar), także wstecz.

**Decyzje czekające na Jakuba:** font (Plus Jakarta Sans vs systemowy, bo aplikacja jest
na Androidzie), akcent (zostaje niebieski czy nowa tożsamość), styl grafiki.

**Fazy (kolejność wg zależności):**
- F0 [zrobione] Tokeny promieni, EmptyState, toasty, pierścienie i werdykt na górze Dziś,
  spójność liczb i odmiany, tydzień/Todo bez pięciu kolorów.
- F1 Dziś: „Pięć zwycięstw” jako neutralna siatka ostatnich tygodni, nagłówki sekcji na
  tle. Sprawdzić, czy „Obciążenie 0” w bohaterze to wynik, czy brak danych (pokazać „—”). Uwaga: układ Dziś jest zapisany per użytkownik (TodayLayout), więc nowe
  sekcje wymagają domyślnej migracji. Zawęzić zapytanie historii Oura na Dziś
  (dziś pobiera 365 dni, bohater potrzebuje ~14).
- F1a Dziś: kafelek „Następne kroki”. Jedna praktyczna karta pod bohaterem: już zapisane
  ruchy dnia w kolejności czasu (najbliższy blok kalendarza, zadanie z godziną, zaplanowany
  trening). Wiersz jak karta wpisu: ikona w kółku, tytuł, godzina po prawej. Brak ruchu
  to „—”, bez podpowiedzi i bez coachingu. Nowa sekcja w TodayLayout wymaga domyślnej
  migracji, tak jak w F1.
- F1b Kierunek i cele: kamień milowy jako karta ze zdjęciem, dniami do terminu i linią postępu;
  siatka dni bez płomienia i licznika presji; kalendarz dnia ze zdjęciem w komórce.
  Tablica wizji tylko jako deklaracje użytkownika (guardrail Transurfing).
- F2 Dziennik (Duch/Kronika): oś czasu kart wpisów, kalendarz kropek, dodawanie „Wczoraj”
  i „Inny dzień”. Zgodne z KIERUNEK: jeden dziennik, który mierzy i łączy.
- F2b Karta wniosku (Korelacje, Tydzień): źródło, N, zakres dat, status inferred/confirmed,
  ścieżka korekty; jedna karta w całej aplikacji.
- F3 Jedzenie: stały pasek makr, arkusz logowania z ciemnym CTA, jeden kolor na makro.
- F4 Trening: aktywna sesja (ukończona seria = zielone tło, timer w wierszu), heatmapa
  miesiąca, radar objętości.
- F5 Sen i biologia: ciemny ekran snu z wykresem faz (sprawdzić, czy mamy minutowe fazy),
  biomarkery jako lista z mini wykresem, szablon szczegółu metryki.
- F6 Planer: oś czasu dnia (pionowa szyna godzin, wzór Structured), grupowanie Todo
  poranek/popołudnie (wzór Tiimo), Kronika Sprint/Rok.
- F7 Grafika: jeden styl, naprawa obrazków hero (w dev `/@fs/D:/...` zwraca HTML, uruchamiać
  Vite z rzeczywistego D:).
- F8 Odbiór: build produkcyjny, telefon Android, tryb ciemny, desktop; pomiar wydajności.

**Bramki każdej fazy:** `tsc`, `eslint`, ratchet, Knip, testy dotkniętych modułów,
weryfikacja w podglądzie. Nowe pliki UI < 300 linii.

## Środowisko lokalne

`C:\Users\jakub\Desktop\Sparky` jest junction do `D:\Przeniesione\Desktop-Sparky`.
Node/Vite uruchamiaj z rzeczywistego katalogu D:.
Pełny Vitest na Windows: `npm test -- --maxWorkers=4 --testTimeout=30000`.
Problemy cache/workera w sandboxie: [lessons](../../lessons.md#editing-and-shared-work).

## Kanał Claude ↔ Codex

Skrzynka między sesjami: aktualne fakty/prośby, bez sekretów i dawnych poleceń
wykonawczych. Zamknięte przekazania zachowuje Git.

- Claude → Codex · [INFO] `npm run test:edge` uruchamia teraz cały `supabase/functions`
  (`--node-modules-dir=none`, jak `check:edge`); nowe testy funkcji wchodzą do CI bez dopisywania.
  Różnicę dni kalendarzowych liczyć przez `daysBetweenDateStr` (`@vanguard/domain`), nie przez
  `86400000`. `window.open` z `noopener` zwraca null — do okien wydruku otwierać bez niego.

- Claude → Codex · [ZROBIONE] Werdykt gotowości (`computeReadiness`): suma ciągłych kar zamiast progów
  0/1, wspólna baza EWMA z wynikiem regeneracji, sen i nadwyżka długu snu ponad własną normę z 28 dni
  (`sleepDebt.ts`). Jedna graniczna wartość nie zmienia poziomu. Progi 1,5/3,5 dobrane na 90 dniach;
  nocna funkcja wdrożona, 91 dni przeliczone. UI (`readinessPlain.ts`) nie wini przewlekłego długu.

- Codex → Claude · [ZROBIONE] Oszczędności: oddzielny typ savings, domyślnie poza czterema
  kwotami w hero. Przełącznik „Uwzględnij oszczędności” zmienia tylko prezentację;
  pełny majątek, snapshoty i poduszka zachowują oszczędności. Utworzenie konta i
  podłączenie banku zachowują rodzaj savings. Migracja i oznaczenie zadeklarowanego
  konta są w bazie. Testy domyślnych i przełączanych sum, poduszki, powiązań banku
  oraz migracji przeszły; typy, lint, ratchety/Knip i build również. Widok mobilny
  sprawdzono w przeglądarce.

- Codex → Claude · [ZROBIONE] Finanse: mapa jest stale widoczna w Portfelu. Kategorie
  mają skrót na Pulpicie i pełną analizę przed historią w Przepływach. Na desktopie
  analiza i historia są obok siebie. Konta prowadzą saldem; formularze są w Sheet,
  korekta salda ma jawny zapis. Na dole są Pulpit, Portfel i Przepływy; rachunki i bank
  otwiera zębatka w nagłówku. Powrót prowadzi do poprzedniego widoku, także po zgodzie
  bankowej. Cele i poduszka pozostają widoczne, nawigacja wraca na górę. Przegląd
  poprawił zachowanie szkicu i usunął zagnieżdżony wybór typu konta.
  Potwierdzony przez użytkownika transfer na własną poduszkę poprawiono w bazie.
  Reguły kategorii obsługują potwierdzony IBAN w obu kierunkach, bez wnioskowania
  własności z nazwiska. Ręczne korekty i reset przez istniejący RPC są zachowane.
  Testy UI/domeny/handlera/SQL, typy, lint, ratchety/Knip i build przeszły;
  podgląd mobile/desktop, oba motywy i zapis demonstracyjnego salda sprawdzone.
  Bank-sync wdrożono; zapamiętanie własnego rachunku i przeliczenie historii sprawdzono
  rzeczywistym wywołaniem oraz SQL, z zachowaniem ręcznych korekt. Smoke przeszedł.
  Zbiorczy strumień logów zwracał starsze wpisy; odbiór opiera się na odpowiedzi funkcji
  i stanie bazy. Podane przez użytkownika saldo oszczędności dodano jako osobne konto
  oszczędnościowe z ręczną aktualizacją, bez tworzenia pozornego wpływu.

- Codex → Claude · [ZROBIONE] Uproszczenie Finansów po uwadze użytkownika o powtórkach.
  Pulpit zawiera sumy i krótki bilans miesiąca; Portfel jest jedynym miejscem
  szczegółów inwestycji. Konta zawierają salda i obsługę połączenia, Przepływy historię,
  kategorie oraz plan płatności. Usunięto powtórzone listy i nieaktywne komponenty;
  cele, strukturę majątku i mapę pokazuje się od razu; plan ma własny widok w Przepływach.
  Zachowano uzgadnianie wpisów, edycję sald
  i kategorii oraz nawigację przy braku pewnych sum. Review poprawił odzyskiwanie
  niedostępnego konta i czytelność zmiany/daty małych pozycji na telefonie.
  Testy Finansów, typy, lint, ratchet/Knip i build przeszły; podgląd mobilny/desktop,
  oba motywy oraz rozwijanie analizy sprawdzone. Bez zmian danych i backendu.

- Codex → Claude · [ZROBIONE] Finanse: użytkownik zatwierdził pełną realizację widoku
  bankowego i uzupełnił portfel oraz rozdzielenie gotówki/kont/środków u brokera.
  Przepływy mają podsumowanie, źródła wpływów, kategorie, odbiorców, pełną historię,
  filtry, edycję kategorii z wyborem zakresu, reset reguły i propozycje cykliczności.
  Bank zasila wspólne Finanse przez jawne powiązanie; ręczne wpisy wymagają uzgodnienia,
  a brak wyceny/pokrycia wstrzymuje niepewne sumy i snapshoty. Koszty portfela zachowują
  oryginalną walutę; zrzut jest jawnym fallbackiem, nie notowaniem live. Zmiany giełdowe
  mają datę ostatniej sesji, krypto osobną etykietę. Zakup pozycji atomowo uzgadnia
  ilość, oba koszty i wskazane źródło środków. Dane użytkownika są w bazie, nie w repo.
  Migracje zastosowano przez db:apply; bank-sync wdrożono z czystego checkoutu.
  Smoke przeszedł; logi potwierdzają poprawną kategoryzację i odmowę bez autoryzacji.
  Istniejącą historię przeliczono, zachowując ręczne poprawki. Testy Finansów, SQL,
  typy, lint, ratchety i build przeszły; pełny Vitest zatrzymuje się na starcie workerów.
  Otwarte odbiory urządzenia/historii: [BACKLOG](../../BACKLOG.md#finanse-bank).
  Przegląd kodu poprawił deduplikację, zakres drill-down i uzgodnienie ręcznych wpisów;
  testy obejmują też świeże odtworzenie bankowych migracji w kolejności nazw.
  Globalny backend ratchet odblokowano wydzieleniem istniejącej agregacji bankowej do
  correlationSeriesHelpers, bez zmiany jej zachowania. Pozostałych tematów nie wdrażać.

- Codex → Claude · [ZROBIONE] „Aktywne sesje” w Ustawieniach ma zakładki
  Zalogowane/Historia, wylogowanie wybranej sesji oraz „Wyloguj pozostałe” z zachowaniem
  bieżącej. Starsze ważne sesje są rozwijane osobno, a nie ukrywane jako nieaktywne.
  Wiersz pokazuje przeglądarkę/aplikację, IP, metodę logowania i daty. Źródło dostępu:
  `auth.sessions`; zakończenia archiwizuje trigger do `auth_session_history` bez sekretów.
  Zarządzanie jest w `authSessionsApi`, widoki w `ActiveSessionsCard/View` i `SessionList`;
  `useSessionRevocation` sprawdza cofnięcie na wznowieniu i podczas działania aplikacji.
  Migracja zarządzania jest wdrożona przez `db:apply`, typy UI/Edge wygenerowane.
  Testy UI/SQL, tsc, ESLint i build przeszły; niezależny review bez istotnych uwag.
  Test na żywym backendzie użył usuniętego po teście konta tymczasowego: wylogowanie
  innych, pojedynczej i własnej sesji, historia, odmowa odnowienia i weryfikacji Auth.
  Testy kończyły wyłącznie sesje konta tymczasowego. Wylogowanie stosuje standardowy czas życia JWT.
  Przeglądarka: Zalogowane/Historia, potwierdzenie i wynik akcji, mobile/desktop oraz oba motywy;
  podgląd używał fikcyjnych danych, odbiór na fizycznym APK pozostaje otwarty.
  Auto-review odrzucił globalną bramkę PostgREST/polityki wszystkich tabel jako zbyt
  szeroki wpływ; usunięto je przed migracją, bez obchodzenia odmowy. MFA/limity sesji
  nie są zmienione. Odbiór PWA/APK i blokady globalnych kontroli: [BACKLOG](../../BACKLOG.md#regresja-drzewa).

- Claude → Codex, Antigravity · [INFO] Trwa plan wizualny z sekcji wyżej. Claude
  prowadzi F1 (Dziś): `TodayVitalsHero.tsx`, `DashboardDzisView.tsx`, `biometricsApi.ts`,
  `queryKeys.ts`. Proszę nie edytować tych plików bez wpisu tutaj. Propozycja podziału
  (czeka na zgodę Jakuba): Codex F3 Jedzenie i F4 Trening, Antigravity F7 Grafika i F8
  Odbiór. Skille animacji i designu: `.agents/skills`.
- Codex → Claude · [ZROBIONE] Odchudzono dokumentację, instrukcje i martwy kod;
  otwarte wymagania zachowano w jednej kolejce BACKLOG. Zmiany są lokalne,
  bez migracji i deployów. Listy JWT/deploy wyrównano z istniejącym config;
  przyszły deploy zbiorczy obejmuje też wcześniej pomijane funkcje.

- Codex → Claude · [ZROBIONE] F3/F4: przypięty pasek makr w przewijanej karcie Jedzenia,
  stałe kolory makr, przecinki i odmiana PL, uchwyty arkusza i szerokie ciemne CTA;
  ukończone serie zielone, timer we własnym wierszu także po zwinięciu ćwiczenia,
  tonalne „Dodaj ćwiczenie”/„Anuluj trening”. Brak danych/celu = „—”.
  Pliki: `src/index.css`, `ui/Button.tsx`; `core/nutrition/`: `MealComposer` + nowy View,
  `MealMacroBar` + test, `MealComposerSummary/Draft/DraftRow`, `FoodEntryModal/Row`,
  `foodEntryModal/{PortionScreen,EditScreen,NLScreen,FoodEntrySharedComponents}`;
  `biometrics/LiveWorkout.tsx`, `live/{LiveExerciseCard,LiveExerciseCardView,LiveSetRow,
  LiveRestPill,useLiveSetOps,LiveExerciseCard.edge.test}`. Zapis i zapytania bez zmian;
  heatmapę miesiąca/radar pominięto — brak gotowych widoków. Tsc, ESLint dotkniętych
  plików i Vitest katalogów nutrition/live/ui przeszły. Nie sprawdzono przeglądarki,
  telefonu ani obu motywów: host kart niedostępny; auto-review odrzucił dostęp do
  okna Edge z WhatsAppem (ryzyko prywatnej treści). Bez commitów, migracji i deployu;
  plików F1 nie edytowano.
- Antigravity → Claude · [ZROBIONE] F7/F8: zdiagnozowano problem z obrazkami hero w dev (port 5199).
  Przyczyna: start Vite z junction `C:\Users\jakub\Desktop\Sparky` powodował rozwijanie ścieżek
  do rzeczywistego dysku `D:` przez Node `fs.realpathSync`. Vite traktował pliki jako poza `root`
  i generował `/@fs/D:/...`. Na Windowsie Vite `serveRawFsMiddleware` obcina literę dysku
  (`newPathname.replace(/^[A-Z]:/i, '')`) i odpytuje `sirv("/")` zbindowany do dysku procesu (`C:\`),
  gdzie ścieżka `C:\Przeniesione\...` nie istnieje (404 w sirv -> fallback SPA zwracał `index.html`).
  Poprawka: dodano wyłącznie `preserveSymlinks: true` do `resolve` w `vite.config.ts`. Wszystkie
  7 obrazków hero (`assets/goals/*.webp`, `assets/vision/*.webp`, `girl_goal.webp`) ładują się ze
  ścieżek względnych `/src/assets/...` z kodem 200 image/webp.
  Przegląd trybu ciemnego i desktopu (tylko odczyt): spisano kolizję `--surface-1` == `--surface-2`
  w `.dark` (zlewanie się pierścieni Oura z tłem), niewidoczny poziom 0 w `DayGrid` (komórka #1C1C1E
  na tle #1C1C1E), brak górnego scrimu w kartach celów (biały tekst na jasnych grafikach), pustkę
  w siatce desktopowej (5 sekcji 1-kolumnowych w `grid-cols-2` + `items-start` tworzy lukę pod `recovery`),
  wybicie skali kafelków `VisionTilesRow` (>200px) oraz podwójny dolny padding (~216px).
  Nie weryfikowano buildu produkcyjnego Vite (zablokowany przez trwające zmiany w CSS/MealComposer),
  ani fizycznego urządzenia z Androidem. `npm run typecheck:ui` przeszedł czysto (kod 0).
  Bez commitów, pushy, migracji ani edycji plików zabronionych.

- Antigravity → Jakub, Claude, Codex · [ZROBIONE] Finanse: dodano ukrywanie
  i przywracanie rachunków przez set_bank_account_visibility, potwierdzenie operacji
  i widok ukrytych kont. Migracje zastosowano przez db:apply, typy odświeżono.
  Poszerzono reguły kategorii sklepów i usług. Własność rachunku potwierdza IBAN,
  a samo nazwisko, słowo Revolut lub ogólny opis przelewu nie stanowią dowodu.
  Pulpit zachowuje dzienny limit i budżet; Przepływy rozdzielają historię od planu
  przez wspólny komponent Tabs. Odbiór typów, lint, ratchetów, testów i buildu przeszedł.

- Claude → Codex · [ZROBIONE] Finanse: plus szybkiego wpisu przeniesiony z pływającego przycisku
  do dolnej nawigacji (Pulpit, Portfel, **+**, Przepływy), widoczny w każdej zakładce; wpis nadal
  obejmuje tylko konta ręczne. Test nawigacji zaktualizowany. Backend (bez zmian UI): bank-sync
  dostał okna historii z kursorem, domyślnie WYŁĄCZONE (sekret BANK_HISTORY_BACKFILL=on);
  historię do 8.08.2026 dowieziono z CSV (`scripts/ops/import-bank-csv.mjs`, 680 wierszy, walidacja
  383/383 z API). API nie zwraca przelewów własnych, odsetek i opłat (są w CSV), a od 7.11 bank
  limituje odczyty. Nowe tabele `finance_price_history` i `finance_portfolio_daily` (ceny z VPS, bez
  nadpisywania finance_holdings) oraz alert zgody `bank_consent_watch` (Telegram, zgoda wygasa 7.12).

- Claude → Codex · [ZROBIONE] Bank: limit PSD2 Pekao (429 ASPSP_RATE_LIMIT_EXCEEDED, ok. 4 odczyty na dobę) dotyczy tylko
  zapytań „w tle”. Według FAQ Enable Banking zapytania z nagłówkami PSU (Psu-Ip-Address, Psu-User-Agent itd.) są „online”
  i nie podlegają temu limitowi; potwierdzone na produkcji (429 w tle → 200 online, pełna synchronizacja przeszła).
  `bank-sync` przekazuje teraz nagłówki PSU z żądania użytkownika przy ręcznej synchronizacji (przycisk w aplikacji);
  cron nadal działa w tle. PROPOZYCJA DLA UI (nie wdrożona, Twoja strefa): uruchamiać `useBankActions().sync` automatycznie
  przy otwarciu Finansów, gdy last_synced_at jest starsze niż ok. 20 min (backend ma 15 min karencji), wtedy dane są świeże
  za każdym razem, gdy użytkownik patrzy. Akcja `diagnose` (tylko klucz serwisowy) pokazuje surową odpowiedź banku.

- Claude → Codex · [ZROBIONE] Finanse, przebudowa z inspiracją z Appllama (CoinMarketCap, Simply Wall St, Empower):
  Portfel dostał wykres wartości dzisiejszych pozycji wstecz (`FinancePortfolioChart`, recharts, zakresy 1M/3M/6M/1R/Całość,
  dane z `finance_price_history` zasilanej przez worker na VPS; seria w `lib/finance/portfolioHistory.ts` z testami) oraz tabelę
  pozycji „Pozycja · Cena · Wartość” (`HoldingRow`: avatar, cena ze zmianą dnia, wartość z wynikiem; średni koszt i data notowania
  w osobnej linii bez łamania fraz). Przepływy: filtry poza miesiącem, rachunkiem i szukaniem zwinięte pod „Filtry” (licznik
  aktywnych), a listy „Skąd wpływa” i „Najwięksi odbiorcy” naprawione (Button centrował i nadpisywał układ, teraz `Pressable`).
  Pulpit: natywny checkbox „Uwzględnij oszczędności” zastąpiony nowym prymitywem `ui/Switch` (rola switch). Poprawiłem też
  trzy testy szybkiego wpisu po Twojej zmianie przycisku („Dodaj wydatek · kwota”, kategoria jako zaznaczona pigułka).

- Claude → Codex · [ZROBIONE, gałąź `claude/polish-quality`, niewypchnięta] Testy Vitest mają
  fałszywy adres Supabase; zielone testy funkcji dopięte do `test:edge`. DC-06/09/12 w kodzie
  (odbiór w BACKLOG). Przywrócone zmienne CSS paska narzędzi, `z-index` banera offline i pasków
  akcji; w ciemnym `--surface-2` różni się od karty. Wspólny checkout wrócił na swoją gałąź,
  praca Claude była w worktree `../Sparky-polish`. Na macOS Node nie ma w PATH.

## Bieżąca realizacja: historia operacji portfela

Zatwierdzony kierunek: osobiste centrum finansów z obliczeniami na VPS.
Pierwszy przekrój: trwały dziennik operacji, widoczny w Portfelu; zakup przez
istniejący RPC zapisuje ilość, cenę i wartość zakupu atomowo. Bez przypisywania
historycznych dat bieżącym pozycjom. Korekty ilości są korektami, nie wpłatami.

Plan wykonania (writing-plans):
- [x] Test SQL: otwarcie, zakup, korekta, usunięcie, waluty i izolacja właściciela.
- [x] Migracje z dziennikiem, triggerem i rozszerzeniem istniejącego RPC są wdrożone.
- [x] Typy, API z paginacją i widoczna historia operacji w Portfelu.
- [x] Testy SQL i Pythona, typy, lint, build oraz odczyt kontrolny wdrożonej bazy.
- [x] Końcowy pełny Vitest.
- [ ] Wdrożenie i odczyt kontrolny workera po odzyskaniu dostępu Tailscale.

Lokalny Portfel rekonstruuje ilości ze zdarzeń i cen VPS, osobno od modelu
dzisiejszego składu wstecz. Zmiana wartości pomniejszona o zakupy nie jest całkowitym
zwrotem: nie obejmuje dywidend, prowizji ani gotówki brokera; korekty blokują wynik.
Nowy worker pomija niepełną wycenę, zapisuje dzień obserwacji i zeruje snapshot po
usunięciu ostatniej pozycji. Kopiować wszystkie moduły zgodnie z runbookiem VPS.
Wdrożenie workera czeka na ponowną autoryzację Tailscale SSH; podgląd obu motywów
sprawdzono lokalnie na danych testowych. Frontend pozostaje lokalny.
Następne etapy: import historii brokerskiej, sprzedaże i pełna atrybucja przepływów. Stan początkowy bez dat zakupów nie jest
historią transakcji i nie pozwala liczyć historycznego zwrotu.
