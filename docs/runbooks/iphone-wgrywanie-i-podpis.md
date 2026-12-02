# iPhone: jak trafiają na niego zmiany i jak odnawia się podpis (instrukcja dla Windowsa)

Dla kogo: dla Ciebie, gdy pracujesz na komputerze z Windowsem, bez Maca i bez Xcode.

## 1. Jak zmiany trafiają na iPhone'a

Aplikacja Sparky na iPhonie to **powłoka** (Capacitor), która otwiera stronę z Vercela: `https://mysparky-os.vercel.app`. Telefon nie trzyma własnej kopii ekranów, więc kod zmieniasz w jednym miejscu.

| Co zmieniasz | Co robisz | Czy potrzebny Mac / Xcode |
|---|---|---|
| Ekrany, jedzenie, trening, przepisy, teksty (wszystko webowe) | `git push origin main` | **Nie** |
| Baza (nowa tabela, kolumna) | `npm run db:apply -- supabase/migrations/<plik>.sql`, potem `npm run db:update-types` | **Nie** |
| Funkcje serwerowe (Supabase) | `npx supabase functions deploy <nazwa> --project-ref pdvqkgfsqziqlhptatgf --no-verify-jwt --import-map supabase/functions/import_map.json` | **Nie** |
| Splash, ikona, widgety, Live Activity, wtyczki w Swift | przebudowa natywna: `npm run mobile:build`, `xcodebuild …`, instalacja na telefonie | **Tak** (Mac z Xcode) |

### Krok po kroku (zmiana webowa)

1. Zmień kod, uruchom testy: `npx vitest run`, `npx tsc --noEmit -p .`.
2. `git commit`, potem `git push origin main`. Hooki (eslint, knip, ratchety) muszą przejść; nie omijaj ich (`--no-verify`).
3. Vercel buduje sam (ok. 1–2 minut). Sprawdź: `gh api repos/:owner/:repo/commits/<hash>/status --jq .state` ma dać `success`.
4. **Na iPhonie zamknij Sparky całkowicie** (przesuń w górę w przełączniku aplikacji) i otwórz od nowa. Dopiero wtedy pobierze nową wersję.

Do działania na Windowsie wystarczą: Git, Node 20+, `gh` (GitHub CLI) i OpenSSH (jest w Windows 10/11).

## 2. Skąd się bierze "podpis" i dlaczego wygasa

Aplikacja jest zainstalowana z darmowego konta deweloperskiego Apple (Personal Team). Takie konto daje **profil podpisu ważny 7 dni**. Po tym czasie iOS przestaje uruchamiać aplikację, dopóki profil nie zostanie odnowiony. Dotyczy to dwóch profili:

- `app.vanguard.os` (aplikacja),
- `app.vanguard.os.widgets` (widżety i Live Activity).

Dane w aplikacji (Supabase) i kod (Vercel) nie giną przy wygaśnięciu, trzeba tylko ponownie podpisać aplikację.

## 3. Jak odnawia się podpis (bez Maca)

Odnawianie robi serwer VPS za pomocą programu **AltKeeper**. Mac nie jest potrzebny.

```
iPhone  <--Tailscale-->  VPS (sparky-vps)  --AltKeeper-->  Apple (nowy profil na 7 dni)
```

- **Automat:** co 4 godziny (cron na VPS) skrypt sprawdza profile. Gdy zostają **mniej niż 3 dni**, odnawia je sam. Zwykle więc profil odnawia się raz na kilka dni, bez Twojego udziału.
- **Warunek:** iPhone musi być osiągalny przez **Tailscale** (adres telefonu `100.90.143.65`, port `49152`). Jeśli Tailscale na telefonie jest wyłączony, odnowienie kończy się wynikiem "iPhone niedostępny".
- **Zalecenie:** w aplikacji Tailscale na iPhonie włącz **VPN On Demand** (Wi-Fi: zawsze łącz, sieć komórkowa: zawsze łącz), żeby tunel był stale aktywny.

### Odnowienie ręczne z Windowsa

**Wariant A: przycisk w panelu (najprostszy).**

1. Zainstaluj Tailscale na Windowsie i zaloguj się na to samo konto co iPhone i VPS.
2. W przeglądarce otwórz panel: `http://sparky-vps:8765` (albo `http://100.100.25.95:8765`).
3. Zakładka **Sparky iOS** → pokazuje, do kiedy ważny jest każdy profil.
4. Na iPhonie sprawdź, że Tailscale jest **Connected** (telefon odblokowany, ta sama sieć).
5. Kliknij **Odnów teraz**. Gdy wynik to "odnowiono", panel pokaże nową datę ważności (+7 dni).

**Wariant B: z terminala (PowerShell).**

```powershell
ssh ubuntu@sparky-vps.tail12ecaa.ts.net
python3 /opt/vps-control-center/sparky_ios.py status     # stan i daty ważności
python3 /opt/vps-control-center/sparky_ios.py force      # wymuś odnowienie obu profili
```

Przy pierwszym logowaniu Tailscale SSH poprosi o potwierdzenie w przeglądarce (link w terminalu).

### Gdy odnowienie się nie udaje

| Komunikat | Co zrobić |
|---|---|
| iPhone niedostępny | Włącz Tailscale na iPhonie, odblokuj telefon, spróbuj ponownie. |
| przekroczono czas oczekiwania | Spróbuj jeszcze raz (przycisk ma limit 4 min na profil). |
| błąd odnowienia / prośba o kod Apple | Apple chce ponownego logowania z kodem 2FA. Zaloguj się na VPS przez SSH i uruchom logowanie AltKeeper (`AltKeeper login <apple-id>` w katalogu `~/.local/share/altkeeper-sparky`), wpisz hasło i kod sam. |
| aplikacja nie otwiera się mimo odnowienia | Zamknij ją całkowicie i uruchom ponownie; w ostateczności usuń i zainstaluj od nowa (wymaga Maca z Xcode). |

## 4. Czego **nie** da się zrobić z Windowsa

- Zbudować i zainstalować **nową wersję natywną** (splash, ikona, widgety, Swift). Do tego trzeba Xcode, czyli Maca (albo płatnego budowania w chmurze macOS).
- Zmienić uprawnień aplikacji (aparat, lokalizacja): to też jest część natywna.

Wszystko inne (ekrany, jedzenie, trening, baza, funkcje serwerowe, odnawianie podpisu) działa z Windowsa.
