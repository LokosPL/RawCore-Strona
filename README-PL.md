# RawCraft WWW

Kod aplikacji działającej na VPS, wyeksportowany 29.11.2026.

- `dist/` zawiera frontend HTML, CSS i JavaScript, obrazy, fonty i publiczne dokumenty PDF.
- `backend/` zawiera API strony, logowanie, sklep, integracje z Minecraftem i Discordem oraz panel administracyjny.
- `scripts/` zawiera sprawdzanie konfiguracji.
- `server.mjs` uruchamia serwer Node.js. `podglad.mjs` uruchamia lokalny podgląd.

## Lokalny podgląd

Wymagany jest Node.js 22.18 lub nowszy. Projekt korzysta z modułów wbudowanych w Node.js.

W katalogu z `package.json` uruchom `node podglad.mjs`, a następnie otwórz `http://127.0.0.1:3220`. Podgląd używa bazy w pamięci i wyłącza płatności. Konfigurację można sprawdzić poleceniem `node scripts/check-config.mjs`.

Do odtworzenia produkcji potrzebna jest własna konfiguracja `.env`. Archiwum zawiera kod i pliki statyczne. Produkcyjne klucze, baza SQLite z kontami i zamówieniami oraz stan treści zapisany w bazie pozostają na VPS. Pliki paczek zasobów Minecraft są obsługiwane przez osobny katalog hostingu.

## Zakładka Voicechat

Adres `/voicechat`, a z gry `/voicechat?wersja=26.3&silnik=fabric`. Lista plików moda Simple Voice Chat jest w `dist/voicechat-data.js` i działa także bez internetu. Serwer strony (`backend/voicechat.mjs`, adres `/api/voicechat`) co 3 godziny pyta Modrinth o nowe pliki i nowe wersje gry. Pobieranie prowadzi zawsze do Modrinth: licencja moda nie pozwala trzymać plików u nas. Testy: `npm test`.
