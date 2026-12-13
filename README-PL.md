# RawCraft WWW

Kod strony RawCraft. To repozytorium jest źródłem prawdy: zmiany wprowadzaj tutaj, a na VPS wgrywaj je przez RAWCRAFT Control (ZIP z aktualizacją, od wersji 2.4.14). Nie edytuj plików bezpośrednio na serwerze, bo następne wgranie je nadpisze, a repo przestanie odpowiadać temu, co działa.

- `dist/` zawiera frontend HTML, CSS i JavaScript, obrazy, fonty i publiczne dokumenty PDF.
- `backend/` zawiera API strony, logowanie, sklep, integracje z Minecraftem i Discordem oraz panel administracyjny.
- `scripts/` zawiera sprawdzanie konfiguracji.
- `server.mjs` uruchamia serwer Node.js. `podglad.mjs` uruchamia lokalny podgląd.

## Lokalny podgląd

Wymagany jest Node.js 22.18 lub nowszy. Projekt korzysta z modułów wbudowanych w Node.js.

W katalogu z `package.json` uruchom `node podglad.mjs`, a następnie otwórz `http://127.0.0.1:3220`. Podgląd używa bazy w pamięci i wyłącza płatności. Konfigurację można sprawdzić poleceniem `node scripts/check-config.mjs`.

Do odtworzenia produkcji potrzebna jest własna konfiguracja `.env`. Archiwum zawiera kod i pliki statyczne. Produkcyjne klucze, baza SQLite z kontami i zamówieniami oraz stan treści zapisany w bazie pozostają na VPS. Pliki paczek zasobów Minecraft są obsługiwane przez osobny katalog hostingu.

## Testy

`npm run check` sprawdza składnię i konfigurację, `npm test` uruchamia testy backendu (podpisy Paybylink, role panelu, nagłówki bezpieczeństwa, ochrona ścieżek). Oba polecenia uruchamia GitHub Actions przy każdym pushu.

## Nagłówki bezpieczeństwa

Publiczne strony wysyłają Content-Security-Policy (skrypty tylko z tej domeny; jedyny skrypt w treści strony jest dopuszczony po skrócie SHA-256 liczonym automatycznie), X-Frame-Options, Referrer-Policy i Permissions-Policy. Gdy dodajesz zewnętrzny serwis (np. nowe API albo widżet), dopisz jego adres w `backend/security-headers.mjs`, inaczej przeglądarka go zablokuje. Nagłówek HSTS (`Strict-Transport-Security`) ustaw w nginx, bo tylko on obsługuje HTTPS.
