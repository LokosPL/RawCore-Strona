# RawCraft WWW

Kod aplikacji działającej na VPS, wyeksportowany 29.11.2026.

- `dist/` zawiera frontend HTML, CSS i JavaScript, obrazy, fonty i publiczne dokumenty PDF.
- `backend/` zawiera API strony, logowanie, sklep, integracje z Minecraftem i Discordem oraz panel administracyjny.
- `scripts/` zawiera sprawdzanie konfiguracji.
- `server.mjs` uruchamia serwer Node.js. `podglad.mjs` uruchamia lokalny podgląd.

## Link do Discorda

Wszystkie przyciski prowadzą na adres `/discord`, a strona przekierowuje z niego na aktualne zaproszenie. Zaproszenie podaje Lobby: to ten sam link, który pokazuje `/discord` w grze. Ostatni dobry link jest zapisany w bazie strony. Wpis `discord` w `dist/konfiguracja.js` jest tylko zapasowy, na czas przed pierwszym połączeniem z Lobby.

## Lokalny podgląd

Wymagany jest Node.js 22.18 lub nowszy. Projekt korzysta z modułów wbudowanych w Node.js.

W katalogu z `package.json` uruchom `node podglad.mjs`, a następnie otwórz `http://127.0.0.1:3220`. Podgląd używa bazy w pamięci i wyłącza płatności. Konfigurację można sprawdzić poleceniem `node scripts/check-config.mjs`.

Do odtworzenia produkcji potrzebna jest własna konfiguracja `.env`. Archiwum zawiera kod i pliki statyczne. Produkcyjne klucze, baza SQLite z kontami i zamówieniami oraz stan treści zapisany w bazie pozostają na VPS. Pliki paczek zasobów Minecraft są obsługiwane przez osobny katalog hostingu.

## Zakładka Voicechat

Adres `/voicechat`, a z gry `/voicechat?wersja=26.3&silnik=fabric`. Lista plików moda Simple Voice Chat jest w `dist/voicechat-data.js` i działa także bez internetu. Serwer strony (`backend/voicechat.mjs`, adres `/api/voicechat`) co 3 godziny pyta Modrinth o nowe pliki i nowe wersje gry. Pobieranie prowadzi zawsze do Modrinth: licencja moda nie pozwala trzymać plików u nas. Testy: `npm test`.

## Tryby, Survival, Rankingi i Pomoc

Lobby co 10 sekund wysyła stan każdego widocznego trybu na `/api/core-bridge/modes` i listę trybów, które gracze mają widzieć. `backend/modes.mjs` sprawdza dane, zapamiętuje je w bazie strony i podaje na `/api/modes` oraz `/api/modes/rankingi?tryb=`. Nowy tryb z RAWCRAFT Control pojawia się więc sam w `/tryby`, na stronie głównej, w sklepie, w rankingach i w stopce, a ukryty znika (także jego podstrona). Gdy Lobby milczy ponad 12 minut, strona pisze „Brak danych”.

Opisy, grafiki i treść podstrony Survival oraz Pomoc techniczna są w `dist/tryby-data.js`. Własną grafikę trybu (1280×720) dodaj jako `dist/assets/tryby/<nazwa>-v1.webp`.

## Podstrona Duels

Adres `/duels` (także `/duels?ranking=sword&sklad=2v2` i `/duels?gracz=Nick`). Serwer Duels co minutę wysyła rankingi, mapy, klasy, cennik i profile do Lobby, a Lobby przesyła je kluczem mostu na `/api/core-bridge/modes`. Strona sprawdza każde pole (`backend/duels.mjs`), zapamiętuje ostatnie dane w bazie (tabela `mode_pages`) i podaje je na `/api/duels` oraz `/api/duels/gracz?nick=`. Link pojawia się sam, gdy tryb pierwszy raz się zgłosi; wcześniej podstrona działa pod swoim adresem i pisze, że tryb jest w przygotowaniu. Terminy edycji pochodzą z RAWCRAFT Control. Wpis w Aktualnościach, który ma w tytule albo kategorii słowo „Duels”, pokaże się też na tej podstronie. Obrazki map i ikon leżą w `dist/assets/duels`, a opisy na czas przed pierwszym startem w `dist/duels-data.js`.

Strona przyjmuje do 40 kategorii i 80 map. Starsza wersja strony przyjmowała 16 kategorii, więc przed wgraniem Duels z 17 kategoriami wgraj najpierw stronę. Gdy dodajesz kategorię albo mapę, dołóż obrazek `dist/assets/duels/kategoria-id-v1.webp` albo `mapa-id-v1.webp` i odśwież `dist/duels-data.js`.

## Potwierdzenia doładowań na e-mail

Po każdej wpłacie strona wysyła kupującemu potwierdzenie umowy z jego oświadczeniami i regulaminem w załączniku (`backend/topup-mail.mjs`). To warunek z ustawy o prawach konsumenta: bez potwierdzenia kupujący zachowuje 14 dni na odstąpienie od umowy, nawet gdy regulamin mówi o braku zwrotów.

Do pliku `.env` na VPS dodaj dane skrzynki i zrestartuj stronę:

```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=adres skrzynki
SMTP_PASSWORD=hasło aplikacji
SMTP_FROM=adres skrzynki
```

Port 465 łączy się od razu szyfrowanym połączeniem, a 587 przez STARTTLS. W Gmailu potrzebne jest hasło aplikacji (konto Google → Bezpieczeństwo → Weryfikacja dwuetapowa → Hasła do aplikacji), a nie zwykłe hasło. Stan wysyłki pokazuje panel administracji: Przegląd → Stan połączeń. Nieudana wysyłka jest ponawiana do 12 razy i nie wstrzymuje doładowania.

## Regulamin i polityka prywatności

Treść jest w `dist/konfiguracja.js`. Po zmianie podnieś `dokumenty.wersja` i utwórz pliki PDF od nowa: `python3 scripts/dokumenty_pdf.py`. Kupujący zawsze akceptuje wersję, która jest właśnie na stronie, a jej pełna treść zapisuje się przy zamówieniu.

## Link z gry do sklepu

`/sklep?nick=Nick&kwota=50` otwiera sklep z wpisanym nickiem i kwotą. Niepoprawne wartości są pomijane.
