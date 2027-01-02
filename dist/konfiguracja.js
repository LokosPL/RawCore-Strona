// RAWCRAFT — TU ZMIENIASZ USTAWIENIA I TREŚĆ STRONY
// Edytuj tylko wartości po dwukropku. Nazw po lewej nie zmieniaj.
// Tekst: "w cudzysłowie". Dłuższa treść: pomiędzy znakami ` poniżej.
// Przecinki i nawiasy zostaw na miejscu. Instrukcja: EDYCJA-STRONY.md.
// Sprawdzenie pliku: npm run sprawdz-config
window.RAWCRAFT_USTAWIENIA = {
  // SERWER I KONTAKT — te ustawienia zmieniasz najczęściej.
  nazwa_serwera: "RawCraft",
  adres_serwera: "rawcraft.pl",
  // Strona sama bierze zaproszenie z bota: to samo, które pokazuje /discord w grze.
  // Ten link jest tylko zapasowy, na wypadek gdyby bot nie podał jeszcze żadnego.
  discord: "https://discord.gg/nNqH5vW7QQ",
  email: "",
  wersja_minecraft: "",
  typ_serwera: "java",
  port_serwera: "auto",

  // AKTUALNOŚCI — najnowszy wpis dodaj na początku listy.
  // Wystarczą tytul i tekst. Reszta jest opcjonalna.
  // widoczny: "tak" = pokaż, "nie" = ukryj. Pusta data nie jest wyświetlana.
  // Grafiki: plik w assets/, np. "news/event.png". Link tworzy się sam.
  aktualnosci: [
    {
      tytul: "Witaj na RawCraft!",
      data: "",
      widoczny: "tak",
      krotki_opis: "Poznaj serwer, sprawdź zasady gry i znajdź swoją ekipę.",
      tekst: `
Od pierwszego drewnianego kilofa po własną bazę. Najlepsze historie w Minecraft pisze się razem.

Dołącz do społeczności RawCraft na Discordzie i bądź na bieżąco z wydarzeniami na serwerze.
`,
      grafika: "kafelek-aktualnosci-v1.webp",
      opis_grafiki: "Tablica ogłoszeń w miasteczku RawCraft o zachodzie słońca"
    }
  ],

  // STRONA GŁÓWNA — znaki | rozdzielają tryby; Enter tworzy nową linię opisu.
  strona_glowna: {
    powitanie: "WITAJ NA SERWERZE",
    tryby: "SURVIVAL | DUELS | KOLEJNE TRYBY",
    naglowek: ["Twoja sieć", "serwerów Minecraft"],
    wyroznij: "serwerów",
    opis: `
Buduj na Survivalu, walcz w Duels i wracaj po nowe tryby.
Jedno konto, jeden portfel i jedna ekipa na całej sieci.
`,
    napis_przycisku: "Dołącz do Discorda",
    zalety: [
      {
        ikona: "piorun",
        tytul: "Osobne serwery",
        opis: "Każdy tryb działa na swoim"
      },
      {
        ikona: "tarcza",
        tytul: "Bezpieczeństwo",
        opis: "Ochrona przed oszustami"
      },
      {
        ikona: "gracze",
        tytul: "Aktywna społeczność",
        opis: "Wspólny czat i Discord"
      },
      {
        ikona: "diament",
        tytul: "Różne tryby",
        opis: "Survival, Duels i kolejne"
      }
    ]
  },

  // DOŁADOWANIA — kwoty w złotych. Bonus naliczany od podanego progu, włącznie.
  sklep: {
    naglowek: `Doładuj swój portfel`,
    opis: `Wybierz kwotę i doładuj portfel na serwerze.
Od 100 zł otrzymasz dodatkowe 10% środków.`,
    doladowania: {
      od: 1,
      do: 500,
      krok: 1,
      kwota_startowa: 100,
      bonus_od: 100,
      bonus_procent: 10,
      szybkie_kwoty: [10, 50, 100, 150, 250, 500]
    }
  },

  // REGULAMIN — treść pomiędzy znakami `. Nagłówki § 1., § 2. itd. tworzą rozwijane sekcje.
  // Pusta linia oddziela punkty. Przy zmianie treści podmień też PDF w dokumenty/.
  // Dokumenty zakupów uzupełnij przed uruchomieniem płatności.
  dokumenty: {
    wersja: "2027-01-01-v1.6-prywatnosc2",
    gotowe_do_sprzedazy: "tak"
  },
  // POLITYKA PRYWATNOŚCI — nagłówki 1., 2. itd. tworzą rozwijane tematy.
  polityka_prywatnosci: `Polityka Prywatności i plików cookies

Serwer Minecraft · strona doładowań Portfela · płatności Paybylink.pl

Obowiązuje od 1 stycznia 2027 r.

ADMINISTRATOR: Bartłomiej Motłoch

KONTAKT: rawcraft@gmail.com · +48 668 032 838

ADRES KORESPONDENCYJNY: ul. Stefana Żeromskiego 4/15, 72-200 Nowogard, Polska

SERWER: rawcraft.pl

W SKRÓCIE: Przetwarzamy dane potrzebne do działania konta Minecraft, zabezpieczenia serwera oraz rozliczenia doładowań i zakupów wewnątrz gry. Dane dotyczące samej płatności obsługuje także niezależny operator Paybylink.pl.

1. O czym informuje ta polityka

Niniejsza Polityka Prywatności wyjaśnia, jak są przetwarzane dane osobowe osób odwiedzających stronę RAWCRAFT, korzystających z serwera Minecraft pod adresem rawcraft.pl, kontaktujących się z Administracją oraz doładowujących Portfel RAWCRAFT.

Na stronie RAWCRAFT gracz może wyłącznie doładować Portfel. Zgromadzone saldo służy następnie do zakupów dostępnych wewnątrz serwera Minecraft; strona nie jest katalogiem bezpośredniej sprzedaży przedmiotów w grze.

Dokument dotyczy ochrony danych osobowych. Zasady wpłat, naliczania bonusów, zakupów w grze, reklamacji i zwrotów określa osobny Regulamin RAWCRAFT.

2. Kto administruje danymi

Administratorem danych osobowych jest Bartłomiej Motłoch, osoba fizyczna prowadząca projekt RAWCRAFT bez zarejestrowanej działalności gospodarczej.

• Adres do korespondencji: ul. Stefana Żeromskiego 4/15, 72-200 Nowogard, Polska.

• E-mail w sprawach danych i prywatności: rawcraft@gmail.com.

• Telefon: +48 668 032 838.

W sprawach związanych z przetwarzaniem danych, w tym realizacją praw wynikających z RODO, należy kontaktować się z Administratorem pod wskazanym adresem e-mail lub pocztą.

3. Jakie dane mogą być przetwarzane

• Dane konta Minecraft: nick gracza, identyfikator UUID, informacje o powiązanym koncie serwera, stan konta i przyznane uprawnienia.

• Dane techniczne: adres IP, daty i godziny połączeń, logi serwera, informacje o wersji klienta i zdarzeniach technicznych niezbędne do działania oraz zabezpieczenia serwera lub strony.

• Dane dotyczące rozgrywki i moderacji: aktywność w grze, zapisane zdarzenia, zgłoszenia naruszeń, podjęte działania administracyjne, a także treść komunikacji udostępnionej w grze w zakresie, w jakim jest ona zapisywana przez system serwera.

• Dane doładowań i Portfela: numer lub identyfikator zamówienia, kwota wpłaty, informacja o statusie transakcji, data jej realizacji, saldo Portfela, bonus promocyjny, historia operacji i zakupów wewnątrz gry.

• Dane kontaktowe: adres e-mail, numer telefonu lub inne informacje podane dobrowolnie w zgłoszeniu, formularzu kontaktowym albo korespondencji.

• Dane przeglądarki: identyfikatory sesji, informacje zapisane w niezbędnych plikach cookies oraz podstawowe informacje o wyświetlaniu strony.

Nie wymagamy podawania imienia, nazwiska ani adresu zamieszkania w celu samego dołączenia do rozgrywki. Dane te mogą być jednak konieczne w przypadkach wynikających z przepisów prawa albo indywidualnej sprawy.

4. Cele i podstawy prawne przetwarzania

• Udostępnienie serwera, obsługa konta i Portfela: wykonanie umowy lub działania przed jej zawarciem — art. 6 ust. 1 lit. b RODO.

• Doładowania, zaksięgowanie wpłat, wysłanie potwierdzenia umowy na e-mail i obsługa zakupów w grze: wykonanie umowy — art. 6 ust. 1 lit. b RODO; wymagane ewidencje i rozliczenia — art. 6 ust. 1 lit. c RODO.

• Odpowiedzi na pytania, reklamacje i odwołania: odpowiednio art. 6 ust. 1 lit. b lub c RODO oraz art. 6 ust. 1 lit. f RODO (sprawne prowadzenie korespondencji, ochrona praw i rozpatrywanie sporów).

• Bezpieczeństwo serwera i strony: zapobieganie oszustwom, naruszeniom regulaminu, atakom i nadużyciom — art. 6 ust. 1 lit. f RODO; uzasadnionym interesem jest ochrona infrastruktury, społeczności i zawartych umów.

• Dochodzenie lub obrona roszczeń: art. 6 ust. 1 lit. f RODO, a w zakresie obowiązków ustawowych — art. 6 ust. 1 lit. c RODO.

• Opcjonalne cele wymagające zgody: jeśli na stronie zostaną wdrożone niekonieczne cookies analityczne, reklamowe albo osobne komunikaty marketingowe, odpowiednią podstawą będzie zgoda — art. 6 ust. 1 lit. a RODO i właściwe przepisy dotyczące komunikacji elektronicznej.

5. Płatności obsługiwane przez Paybylink.pl

Doładowania Portfela RAWCRAFT są opłacane za pośrednictwem Paybylink.pl. Operatorem tego systemu jest Systemy Płatnicze Robert Paszkowski, al. Jana Pawła II 22, 00-133 Warszawa, NIP 1182105129 (wpis do rejestru KNF: MIP31/2019).

Na potrzeby rozpoczęcia i przypisania płatności mogą być przekazywane dane niezbędne do identyfikacji transakcji, w szczególności identyfikator zamówienia, kwota i opis płatności oraz dane kontaktowe, jeśli są wymagane w danym procesie zakupowym. RAWCRAFT otrzymuje informacje konieczne do rozliczenia wpłaty, np. numer transakcji i status płatności.

Paybylink.pl jest odrębnym administratorem danych w zakresie prowadzenia własnych usług płatniczych. Zależnie od metody płatności w obsłudze danych mogą uczestniczyć również banki lub inni dostawcy płatniczy. RAWCRAFT nie prosi o przesyłanie haseł do bankowości ani pełnych danych karty w korespondencji.

Informacje o przetwarzaniu danych przez Paybylink znajdują się na stronie: https://paybylink.pl/polityka-prywatnosci/. Reklamacje dotyczące przyznania salda Portfela należy kierować do RAWCRAFT; kwestie techniczne samej usługi płatniczej mogą wymagać kontaktu również z operatorem.

6. Portfel gracza i zapisy transakcji

Portfel RAWCRAFT jest wewnętrznym zapisem salda przypisanym do konta Minecraft. Rejestrujemy wpłaty, przyznane jednostki, bonusy i wydatki w grze w zakresie koniecznym do prawidłowego świadczenia usługi, wyjaśniania błędów i obsługi reklamacji.

Przy pojedynczym doładowaniu od 100,00 zł naliczany jest bonus 10% wartości wpłaty, zgodnie z aktualnym Regulaminem RAWCRAFT. Informacja o doładowaniu, bonusie i łącznej kwocie uznania Portfela może być utrwalona w historii transakcji.

Historia Portfela nie oznacza publicznego ujawniania danych płatniczych gracza. Dostęp do informacji o rozliczeniach mają jedynie osoby i podmioty, dla których jest on niezbędny do realizacji powyższych celów.

7. Komu dane mogą być udostępniane

Dane mogą być udostępniane lub powierzane wyłącznie w zakresie niezbędnym do określonego celu następującym kategoriom odbiorców:

• dostawcom hostingu serwera Minecraft, strony internetowej i baz danych oraz dostawcom poczty elektronicznej;

• operatorowi Paybylink.pl i innym uczestnikom wybranej metody płatności, gdy jest to niezbędne do rozliczenia wpłaty;

• osobom upoważnionym do administrowania serwerem, rozpatrywania zgłoszeń i obsługi technicznej;

• doradcom prawnym lub księgowym, jeśli ich udział jest konieczny;

• uprawnionym organom publicznym, wyłącznie w przypadkach wymaganych prawem.

Podmioty działające na zlecenie Administratora przetwarzają dane w granicach odpowiednich upoważnień lub umów powierzenia, jeżeli są one wymagane przez RODO.

8. Jak długo przechowujemy dane

• Konto Minecraft i Portfel: przez czas utrzymywania konta i salda, a po zakończeniu korzystania z usług — przez okres potrzebny na rozliczenie umowy, obsługę reklamacji lub ochronę przed roszczeniami.

• Historia wpłat i dokumenty rozliczeniowe: przez okresy wymagane przepisami podatkowymi i innymi właściwymi regulacjami; w typowym przypadku dokumentacja podatkowa jest przechowywana do upływu okresu przedawnienia zobowiązania podatkowego (zasadniczo 5 lat od końca roku, w którym upłynął termin płatności podatku).

• Adres e-mail podany przy doładowaniu: razem z zamówieniem jako dowód wysłania potwierdzenia umowy; przy zamówieniu nieopłaconym usuwamy go po 30 dniach.

• Logi techniczne i informacje bezpieczeństwa: co do zasady do 90 dni; dłużej, jeśli konkretne zdarzenie wymaga zabezpieczenia dowodów, analizy incydentu lub ochrony roszczeń.

• Korespondencja i zgłoszenia: przez okres rozpatrywania sprawy i do 12 miesięcy po jej zakończeniu, chyba że dłuższy okres jest potrzebny ze względu na spór, reklamację lub obowiązek prawny.

• Informacje o karach: przez czas obowiązywania ograniczenia i okres niezbędny do rozpatrywania odwołań; przy stałej blokadzie — tak długo, jak jest to uzasadnione egzekwowaniem tej blokady, z okresową oceną potrzeby dalszego przechowywania.

• Pliki cookies: zgodnie z czasem życia danego pliku i ustawieniami przeglądarki; identyfikatory sesyjne mogą wygasać po zakończeniu sesji.

Po upływie odpowiedniego okresu dane są usuwane lub anonimizowane, o ile nie zachodzi inna zgodna z prawem podstawa dalszego przetwarzania.

9. Pliki cookies i podobne technologie

Strona RAWCRAFT może używać cookies niezbędnych do wyświetlania strony, utrzymania sesji, ochrony formularzy i poprawnego działania doładowań. Ich stosowanie nie wymaga osobnej zgody w zakresie przewidzianym przepisami.

Cookies analityczne, reklamowe i inne niekonieczne technologie — jeśli zostaną użyte — wymagają uprzedniej odpowiedniej zgody użytkownika, z możliwością jej odmowy i późniejszego wycofania. Samo odwiedzanie strony nie oznacza zgody na takie cookies.

Ustawieniami cookies można zarządzać w przeglądarce, w tym Safari na iPhonie. Odrzucenie niezbędnych cookies może uniemożliwić zalogowanie lub prawidłowe przeprowadzenie doładowania. W przypadku wdrożenia zewnętrznych narzędzi analitycznych lub reklamowych informacja o ich dostawcach i okresach działania powinna być przedstawiana także w ustawieniach zgód strony.

10. Prawa osób, których dane dotyczą

W zakresie określonym przez RODO użytkownik ma prawo do: dostępu do danych i otrzymania ich kopii, sprostowania, usunięcia, ograniczenia przetwarzania, przenoszenia danych, a także wniesienia sprzeciwu wobec przetwarzania opartego na prawnie uzasadnionym interesie.

Jeżeli dane są przetwarzane na podstawie zgody, można ją w każdej chwili wycofać bez wpływu na zgodność z prawem przetwarzania dokonanego przed wycofaniem.

Wniosek można wysłać na rawcraft@gmail.com. Administrator może poprosić o informacje pozwalające potwierdzić tożsamość wnioskodawcy, jeżeli jest to potrzebne do bezpiecznego udostępnienia danych. Co do zasady odpowiedź jest udzielana w ciągu miesiąca, z możliwością przedłużenia w przypadkach dopuszczonych przez RODO.

Użytkownik ma także prawo wniesienia skargi do Prezesa Urzędu Ochrony Danych Osobowych (ul. Stanisława Moniuszki 1A, 00-014 Warszawa; aktualne dane kontaktowe: uodo.gov.pl).

11. Osoby niepełnoletnie

RAWCRAFT jest społecznością Minecraft, z której mogą korzystać również osoby niepełnoletnie. W odniesieniu do danych dzieci stosujemy szczególną ostrożność i ograniczamy zakres danych do tego, co potrzebne do funkcjonowania serwera oraz obsługi zamówień.

Jeżeli konkretna operacja przetwarzania opiera się na zgodzie w związku z usługą społeczeństwa informacyjnego oferowaną bezpośrednio dziecku, w Polsce dla osoby poniżej 16. roku życia zgoda lub jej zatwierdzenie przez osobę sprawującą władzę rodzicielską może być wymagane zgodnie z art. 8 RODO. Nie dotyczy to automatycznie wszystkich operacji opartych na wykonaniu umowy lub obowiązku prawnego.

Rodzic lub opiekun może kontaktować się z Administratorem w sprawach danych dziecka pod adresem rawcraft@gmail.com.

12. Bezpieczeństwo i decyzje techniczne

Administrator ogranicza dostęp do danych do osób, którym jest on niezbędny, i stosuje zabezpieczenia odpowiednie do ryzyka. Użytkownik powinien chronić dostęp do konta Minecraft oraz nie przesyłać haseł ani poufnych danych płatniczych w czacie lub wiadomościach do Administracji.

Na serwerze mogą działać automatyczne mechanizmy wykrywania nadużyć lub nieprawidłowych operacji. Mogą one służyć zabezpieczeniu rozgrywki i sygnalizowaniu potrzeby moderacji. Od decyzji dotyczących konta gracz może odwołać się zgodnie z Regulaminem RAWCRAFT.

Jeżeli w przyszłości zostaną wprowadzone procesy wyłącznie zautomatyzowanego podejmowania decyzji w rozumieniu art. 22 RODO, użytkownicy otrzymają wymagane informacje o zasadach ich działania i przysługujących prawach.

13. Przekazywanie danych poza EOG

RAWCRAFT korzysta z usług podmiotów zewnętrznych niezbędnych do utrzymania strony, serwera i płatności. To, czy dane są przekazywane poza Europejski Obszar Gospodarczy, zależy od infrastruktury faktycznie wykorzystywanej przez danego dostawcę.

Gdyby takie przekazywanie następowało, powinno odbywać się na podstawie mechanizmów dopuszczonych przez RODO, w tym odpowiedniej decyzji Komisji Europejskiej lub standardowych klauzul umownych z wymaganymi zabezpieczeniami. Informacje o konkretnym transferze i stosowanych zabezpieczeniach można uzyskać, kontaktując się z Administratorem.

14. Zmiany Polityki Prywatności

Polityka może być aktualizowana m.in. wskutek zmian przepisów, konfiguracji strony, zasad działania Portfela lub wykorzystywanych dostawców. Aktualna wersja będzie publikowana w serwisie RAWCRAFT, a w przypadku istotnych zmian — komunikowana w sposób odpowiedni do ich charakteru.

Data obowiązywania niniejszej wersji: 1 stycznia 2027 r.

RAWCRAFT | rawcraft.pl | rawcraft@gmail.com | +48 668 032 838`,
  regulamin: `
REGULAMIN SERWERA, STRONY I DOŁADOWAŃ RAWCRAFT
Wersja 1.6 • Obowiązuje od 1 stycznia 2027 r.

PROJEKT / ADRES SERWERA: RAWCRAFT • rawcraft.pl
USŁUGODAWCA: Bartłomiej Motłoch, osoba fizyczna bez zarejestrowanej działalności gospodarczej
KONTAKT: rawcraft@gmail.com • +48 668 032 838
ADRES: ul. Stefana Żeromskiego 4/15, 72-200 Nowogard, Polska

Jak działa sklep? Na stronie RAWCRAFT gracz wyłącznie doładowuje Portfel. Saldo służy następnie do zakupów wewnątrz serwera Minecraft. Przy doładowaniu od 100,00 zł (włącznie) Portfel otrzymuje dodatkowy bonus 10% wartości wpłaty, widoczny przed płatnością. Doładowanie dostarczamy od razu, dlatego po dopisaniu go do Portfela nie zwracamy pieniędzy, z wyjątkiem przypadków z § 9.

§ 1. Postanowienia ogólne

1. RAWCRAFT jest prywatnym projektem społecznościowym związanym z grą Minecraft, prowadzonym przez Bartłomieja Motłocha, osobę fizyczną bez zarejestrowanej działalności gospodarczej, dalej „Usługodawcę” lub „Administratora”.

2. Regulamin określa zasady korzystania z serwera Minecraft RAWCRAFT pod adresem rawcraft.pl, strony internetowej umożliwiającej wyłącznie doładowania Portfela oraz korzystania z salda na zakupy w grze Minecraft.

3. Dane identyfikacyjne i kontaktowe Usługodawcy: Bartłomiej Motłoch, ul. Stefana Żeromskiego 4/15, 72-200 Nowogard, Polska, e-mail: rawcraft@gmail.com, tel. +48 668 032 838.

4. Kontakt w sprawach technicznych, reklamacji, odstąpienia od umowy i płatności odbywa się za pośrednictwem adresu rawcraft@gmail.com. Kontakt telefoniczny w sprawach zakupów: +48 668 032 838.

5. Doładowania są dobrowolne. Gracz powinien zapoznać się z regulaminem przed doładowaniem Portfela oraz z opisem rzeczy dostępnej w grze przed wydaniem salda.

6. RAWCRAFT nie jest oficjalnym serwerem Minecraft, ani projektem sponsorowanym, zatwierdzonym lub powiązanym z Mojang Studios bądź Microsoft. Minecraft jest znakiem odpowiednich uprawnionych podmiotów.

§ 2. Definicje

1. Gracz/Użytkownik – osoba korzystająca ze strony, serwera Minecraft lub Portfela RAWCRAFT.

2. Konto – konto gracza powiązane z serwerem RAWCRAFT, identyfikowane w szczególności nickiem i UUID.

3. Sklep internetowy/strona doładowań – część strony RAWCRAFT służąca wyłącznie do doładowań Portfela za rzeczywiste pieniądze; nie służy do bezpośredniego zakupu przedmiotów w grze.

4. Sklep w grze – funkcja dostępna po połączeniu z serwerem Minecraft, w której można wykorzystać saldo Portfela do nabywania oferowanych elementów rozgrywki.

5. Portfel RAWCRAFT – wewnętrzny zapis jednostek zakupowych przypisanych do Konta i przeznaczonych wyłącznie do rozliczania zakupów na serwerze RAWCRAFT.

6. Doładowanie – dokonana na stronie wpłata powodująca zasilenie Portfela, ewentualnie wraz z bonusem promocyjnym.

7. Saldo płatne – jednostki Portfela odpowiadające kwocie rzeczywiście wpłaconej przez użytkownika.

8. Saldo bonusowe – dodatkowe jednostki Portfela przyznane nieodpłatnie w ramach oferty promocyjnej.

9. Przedmiot w grze – przedmiot wirtualny, funkcja, uprawnienie lub inny element rozgrywki oferowany wyłącznie przez system zakupowy wewnątrz serwera.

10. Administracja – Administrator oraz osoby przez niego upoważnione do moderowania serwera i rozpatrywania zgłoszeń.

11. Trwały nośnik – sposób przechowywania informacji umożliwiający ich odtworzenie w niezmienionej postaci, np. e-mail.

12. RawCoins (RC) – darmowa waluta sieci zdobywana wyłącznie w grze (m.in. za grę, parkour, prezenty i Koło Fortuny w Lobby), służąca do kluczy do Skrzyni Lobby i podobnych funkcji; nie jest częścią Portfela, nie można jej kupić, sprzedać ani wypłacić.

13. Skrzynka (/mailbox) – lista wiadomości dla gracza w grze: aktualności ze strony, promocje, ważne ogłoszenia, rekompensaty, nagrody i rzeczy czekające na odebranie.

§ 3. Dostęp do serwera i zasady techniczne

1. Dostęp do serwera odbywa się przez adres rawcraft.pl i wymaga spełnienia bieżących wymagań technicznych gry oraz serwera.

2. Użytkownik powinien korzystać z prawidłowo nabytej kopii Minecraft i przestrzegać zasad korzystania z gry.

3. Gracz odpowiada za należyte zabezpieczenie danych uwierzytelniających do konta; w razie podejrzenia przejęcia konta powinien niezwłocznie podjąć działania zabezpieczające.

4. Dostępność poszczególnych trybów, map i funkcji może się zmieniać z powodów technicznych lub organizacyjnych, z poszanowaniem odpłatnie zawartych umów.

5. Warunki techniczne konieczne do korzystania z określonego produktu cyfrowego wskazywane są w jego opisie przed zakupem.

§ 4. Zasady zachowania i uczciwej rozgrywki

1. Każdy gracz jest zobowiązany do poszanowania innych osób, zasad fair play oraz obowiązującego prawa.

2. Zabronione jest używanie cheatów, niedozwolonych klientów, exploitów, botów i automatyzacji przyznającej nieuczciwą przewagę, chyba że dana funkcja została wyraźnie dopuszczona w zasadach trybu.

3. Zabrania się wykorzystywania błędów serwera, duplikowania przedmiotów, obchodzenia zabezpieczeń, zakłócania działania infrastruktury lub podejmowania prób nieautoryzowanego dostępu.

4. Niedozwolone są groźby, nękanie, ujawnianie cudzych danych osobowych, treści bezprawne, oszustwa, spam oraz uporczywe prowokowanie konfliktów.

5. Zabrania się podszywania pod Administrację i innych graczy oraz fałszowania dowodów w zgłoszeniach.

6. Zabrania się promocji innych serwerów i zewnętrznych usług w kanałach RAWCRAFT bez zgody Administracji.

7. Zabroniona jest sprzedaż za rzeczywiste pieniądze kont, przedmiotów, waluty, usług lub zasobów serwera pomiędzy graczami, jeśli nie została wyraźnie dozwolona przez RAWCRAFT i zgodna z zasadami Minecraft.

8. Błędy i incydenty bezpieczeństwa należy zgłaszać na rawcraft@gmail.com; nie wolno wykorzystywać ich do osiągania korzyści.

9. Nagrody w grze (RawCoins za grę, parkour, prezenty, Koło Fortuny i codzienne nagrody) przysługują za uczciwą grę. Zabronione jest zdobywanie ich przy użyciu makr, botów, latania, modyfikacji klienta, wykorzystywania błędów trasy parkour lub wielu kont jednej osoby; Administracja może takie nagrody cofnąć i usunąć wynik z tablicy rekordów.

10. Informacje w Skrzynce (/mailbox) mają charakter informacyjny i służą wygodzie gracza; treści o promocjach, rekompensatach i zmianach w zasadach nie zastępują tego regulaminu ani warunków widocznych przed zakupem.

§ 5. Moderacja, blokady i odwołania

1. W przypadku naruszenia regulaminu Administracja może, stosownie do wagi i powtarzalności naruszenia, zastosować ostrzeżenie, wyciszenie, ograniczenie funkcji, czasową blokadę lub trwałe zablokowanie dostępu.

2. W przypadku wykorzystania błędu lub oszustwa Administracja może wycofać bezprawnie uzyskane zasoby i przywrócić stan danych, jeżeli jest to technicznie możliwe.

3. Poważne naruszenia bezpieczeństwa mogą skutkować natychmiastową blokadą bez wcześniejszego ostrzeżenia.

4. Od decyzji moderacyjnej można odwołać się, opisując sprawę i podając nazwę konta, na adres rawcraft@gmail.com. Odwołanie jest rozpatrywane indywidualnie.

5. Blokada Konta nie powoduje automatycznego przepadku niewykorzystanego opłaconego salda Portfela ani nie pozbawia użytkownika prawa do reklamacji. Sama blokada nie jest podstawą zwrotu dostarczonego doładowania; wyjątki określa § 9.

6. Ewentualne rozliczenie świadczeń dostępnych w okresie blokady odbywa się zgodnie z treścią umowy, przyczyną blokady i właściwymi przepisami prawa.

§ 6. Strona doładowań i zawieranie umów

1. Jedyną odpłatną funkcją sklepu na stronie internetowej RAWCRAFT jest doładowanie Portfela gracza. Strona nie oferuje bezpośredniego zakupu przedmiotów, rang, pakietów ani innych korzyści w grze.

2. Przedmioty i inne elementy rozgrywki nabywa się wyłącznie na serwerze Minecraft, za uprzednio zgromadzone saldo Portfela. Opisy oraz warunki zakupu tych rzeczy przedstawiane są w grze.

3. Gracz na stronie wybiera kwotę doładowania (np. przy pomocy suwaka lub pola kwoty), sprawdza wartość ewentualnego bonusu i łączną kwotę, jaka zostanie zaksięgowana na Portfelu, oraz potwierdza płatność.

4. Kwota wpłaty podawana jest w złotych polskich (PLN). Przed zamówieniem użytkownik otrzymuje informację o ostatecznej kwocie do zapłaty, uwzględniającej wymagane opłaty, jeżeli występują.

5. Doładowanie jest przypisywane do Konta Minecraft powiązanego z profilem użytkownika. Użytkownik powinien przed zapłatą sprawdzić poprawność tego powiązania.

6. Do złożenia zamówienia wymagane jest zaakceptowanie regulaminu, złożenie oświadczenia z § 9 ust. 3 oraz użycie przycisku jednoznacznie informującego o obowiązku zapłaty. Umowa doładowania zostaje zawarta po przyjęciu zamówienia przez RAWCRAFT.

7. Wpłata jest realizowana za pośrednictwem operatora płatności wskazanego podczas zamówienia. RAWCRAFT nie wymaga przekazywania Administratorowi danych karty płatniczej.

8. Po potwierdzeniu wpłaty użytkownik otrzymuje potwierdzenie zawarcia umowy na trwałym nośniku, pocztą elektroniczną na adres podany w zamówieniu. Udostępniana jest również historia doładowań i wydatków związanych z wpłatą rzeczywistych pieniędzy.

9. Zasilenie Portfela nie stanowi automatycznego zakupu jakiejkolwiek rzeczy w grze: dopiero odrębna czynność użytkownika na serwerze powoduje wydanie odpowiedniej części salda.

10. Na żądanie kupującego wystawiany jest dokument potwierdzający sprzedaż w zakresie wymaganym prawem.

§ 7. Portfel RAWCRAFT, doładowania i bonusy

1. Portfel to system rozliczeń działający wyłącznie w ramach serwera Minecraft RAWCRAFT. Jednostki Portfela są wyświetlane jako kwoty w złotych, ale służą jedynie do zakupów w grze, a nie jako pieniądz do swobodnego obrotu.

2. Każda prawidłowa wpłata zwiększa saldo płatne w proporcji 1 zł wpłaty = 1 jednostka Portfela oznaczona jako 1 zł. Przykładowo wpłata 50 zł zwiększa dostępne saldo płatne o 50 zł w interfejsie gry.

3. Bonus promocyjny nalicza się od pojedynczego doładowania wynoszącego co najmniej 100,00 zł, łącznie z kwotą równą dokładnie 100,00 zł. Przy mniejszych wpłatach bonus nie przysługuje, chyba że opublikowano odrębną promocję.

4. Dla pojedynczego doładowania w kwocie co najmniej 100,00 zł bonus wynosi 10% rzeczywiście wpłaconej kwoty. Przykłady: wpłata 100 zł = 110 zł salda; wpłata 150 zł = 165 zł salda; wpłata 500 zł = 550 zł salda. Wartości salda oznaczają jednostki do wydania wyłącznie w grze, a nie środki do wypłaty. Przed potwierdzeniem wpłaty strona pokazuje kwotę rzeczywistej płatności, bonus oraz łączne saldo do przyznania.

5. Bonus 10% nalicza się do każdego osobnego, kwalifikującego się doładowania; nie sumuje się drobniejszych wpłat w celu osiągnięcia progu 100 zł. Warunki oraz kwota bonusu prezentowane przed złożeniem zamówienia są wiążące dla danego doładowania; późniejsze zmiany oferty nie obniżają bonusów prawidłowo przyznanych.

6. Saldo płatne i saldo bonusowe mogą być przeznaczone na przedmioty i funkcje dostępne w sklepie wewnątrz gry, zgodnie z opisami oraz cenami pokazywanymi graczowi przed potwierdzeniem każdego zakupu.

7. Saldo Portfela i bonusy nie służą do płatności poza RAWCRAFT; nie można ich wypłacać w gotówce, przekazywać na inne serwery, wymieniać na inne waluty, ani nimi handlować. Nie ogranicza to reklamacji i zwrotów należnych na podstawie § 9.

8. RAWCRAFT zapewnia ewidencję rzeczywistych wpłat, naliczonych bonusów oraz wykorzystania salda na serwerze. Rozliczenie wykorzystanych jednostek powinno pozwalać ustalić, jaka część salda pochodzi z wpłat, a jaka z bonusów; użytkownik może zapytać o tę informację przez rawcraft@gmail.com.

9. Dostępne saldo jest aktualizowane bez zbędnej zwłoki po skutecznym potwierdzeniu płatności. Przy braku doładowania lub błędnym bonusie użytkownik powinien zgłosić numer transakcji i nick Minecraft na rawcraft@gmail.com.

10. Bonus nie jest wpłatą w pieniądzach i nie podlega zamianie na gotówkę ani zwrotowi. Jeżeli na podstawie § 9 RAWCRAFT zwraca wpłatę, odpowiadający jej niewykorzystany bonus jest anulowany.

11. Jeżeli środki Portfela posłużyły już do zakupów w grze, reklamacja lub zwrot należny na podstawie § 9 są rozpatrywane z uwzględnieniem dokonanych zakupów, praw konsumenta i konieczności uniknięcia podwójnego zwrotu tej samej wpłaty.

12. Niewykorzystane saldo pochodzące z wpłat nie wygasa wyłącznie z powodu nieaktywności Konta. Ewentualny termin ważności bonusu musi być wyraźnie podany przed doładowaniem; jeśli go nie podano, bonus nie wygasa tylko z powodu braku aktywności.

13. Portfel jest przypisany do konkretnego Konta Minecraft i nie jest standardowo przenoszony pomiędzy Kontami. W przypadku błędnego przypisania należy zgłosić problem do Administracji.

14. Zablokowanie Konta, reset mapy lub zakończenie serwera nie powodują automatycznego przepadku niewykorzystanych wpłat. Rozliczenie następuje na zasadach wynikających z zawartej umowy i właściwych przepisów.

15. Promocje czasowe. RAWCRAFT może okresowo ogłaszać promocje doładowań Portfela, polegające na pomnożeniu doładowania (np. ×1,2 lub ×2) albo na dodaniu stałej kwoty od określonego progu wpłaty. Część przyznana ponad rzeczywistą wpłatę jest saldem bonusowym w rozumieniu § 2 pkt 8 i podlega pkt 7, 10 i 12 niniejszego paragrafu.

16. Zakres, wysokość, próg wpłaty, czas rozpoczęcia i zakończenia promocji są podawane na stronie, w grze (w tym w Skrzynce /mailbox i w Lobby) oraz na Discordzie. Dla danego doładowania wiążące są warunki wyświetlone przed złożeniem zamówienia, także w zakresie ewentualnego łączenia promocji z bonusem 10% z pkt 3–5.

17. Promocja obejmuje doładowania, których płatność została potwierdzona w czasie jej trwania i zaksięgowana przez serwer; zamówienie opłacone po zakończeniu promocji z niej nie korzysta. Skrócenie lub zakończenie promocji działa tylko na przyszłość i nie zmniejsza bonusów prawidłowo przyznanych.

18. RawCoins nie są częścią Portfela, nie podlegają zamianie na gotówkę ani zwrotowi pieniędzy. W razie awarii lub przerwy w działaniu serwera RAWCRAFT może dobrowolnie przyznać graczom rekompensatę (np. RawCoins lub czasowe podwojenie RawCoins za grę); rekompensata taka nie jest uznaniem roszczenia ani zwrotem i nie ogranicza ustawowych praw konsumenta. Informacja o przyznanej rekompensacie trafia do Skrzynki gracza.

§ 8. Zakupy wewnątrz gry Minecraft

1. Zakup przedmiotu wirtualnego lub innej funkcji możliwy jest wyłącznie po wejściu na serwer RAWCRAFT i użyciu udostępnionego w grze systemu zakupów.

2. Zakupy na serwerze są rozliczane z dostępnego salda Portfela. Samo przeglądanie oferty, doładowanie Portfela lub posiadanie bonusu nie powoduje automatycznego nabycia przedmiotu.

3. Przed potwierdzeniem zakupu gracz powinien otrzymać informację o nazwie przedmiotu lub funkcji, jej cenie w jednostkach Portfela, sposobie działania i istotnych ograniczeniach, w tym czasie obowiązywania, jeżeli występuje.

4. Po potwierdzeniu zakupu w grze system odejmuje z Portfela cenę podaną przed zatwierdzeniem i udostępnia kupiony element zgodnie z opisem oferty.

5. Jeżeli saldo Portfela jest zbyt niskie, zakup nie zostanie wykonany; gracz może ponownie wejść na stronę doładowań i zasilić Portfel.

6. Błędy związane z naliczeniem ceny, nieotrzymaniem przedmiotu lub działaniem kupionej funkcji należy zgłosić na rawcraft@gmail.com, podając nick, przybliżoną datę i opis problemu.

7. Zakupy wewnątrz gry oraz zakres dostępnych świadczeń powinny być zgodne z aktualnymi zasadami komercyjnego korzystania z Minecraft i z obowiązującym prawem.

8. Uprawnienia konsumenckie dotyczące zakupionych w grze treści lub usług cyfrowych są oceniane według ich rzeczywistego charakteru, także gdy płatność nastąpiła za pośrednictwem wcześniej doładowanego Portfela.

§ 9. Brak zwrotów za doładowania i wyjątki wymagane prawem

1. Doładowanie Portfela jest dostarczane od razu po potwierdzeniu wpłaty. Po dopisaniu całej kwoty do Portfela RAWCRAFT nie zwraca za nie pieniędzy i nie zamienia salda na gotówkę. Wyjątki są wymienione w ust. 5.

2. Konsument, który zawiera umowę na odległość, może co do zasady odstąpić od niej w ciągu 14 dni bez podania przyczyny (art. 27 ustawy z dnia 30 maja 2014 r. o prawach konsumenta). Prawo to nie przysługuje, jeżeli doładowanie zostało w całości dostarczone przed upływem tego terminu, na wyraźne życzenie konsumenta i na zasadach określonych w art. 38 ust. 1 tej ustawy.

3. Dlatego przed zapłatą konsument składa wyraźne oświadczenie, że chce otrzymać doładowanie od razu i że wie o utracie prawa odstąpienia po dopisaniu całej kwoty do Portfela. Pole tego oświadczenia nie jest zaznaczone z góry. Bez niego nie można złożyć zamówienia na stronie.

4. Po wpłacie RAWCRAFT przesyła na podany adres e-mail potwierdzenie zawarcia umowy wraz z treścią oświadczenia z ust. 3 i regulaminem. Jeżeli konsument nie złożył tego oświadczenia albo RAWCRAFT nie przekazał mu potwierdzenia, konsument zachowuje prawo odstąpienia od umowy w ustawowym terminie.

5. RAWCRAFT zwraca pieniądze, gdy:

• doładowanie nie zostało dostarczone albo trafiło w złej kwocie lub na inne Konto z przyczyn leżących po stronie RAWCRAFT i nie da się tego niezwłocznie poprawić;

• płatność pobrano dwa razy albo w innej kwocie niż w zamówieniu;

• płatności dokonano bez zgody właściciela środka płatniczego i zostało to wyjaśnione zgodnie z § 13;

• umowę zawarła osoba niepełnoletnia bez wymaganej zgody przedstawiciela ustawowego, a zwrot wynika z przepisów Kodeksu cywilnego;

• konsument zachował prawo odstąpienia od umowy i skutecznie z niego skorzystał;

• zwrot przysługuje z powodu niezgodności doładowania lub rzeczy kupionej w grze z umową;

• serwer lub sklep kończy działalność, w zakresie niewykorzystanego salda płatnego;

• zwrot nakazują inne bezwzględnie obowiązujące przepisy albo orzeczenie uprawnionego organu.

6. Podstawą zwrotu nie jest w szczególności zmiana zdania po dostarczeniu doładowania, wydanie salda, wynik losowania w grze, przerwa w graniu ani zapowiedziany reset świata.

7. Rzecz lub funkcja kupiona w grze za saldo Portfela jest dostarczana od razu po potwierdzeniu zakupu. Przed potwierdzeniem gracz widzi cenę i opis. Do takich zakupów stosuje się odpowiednio ust. 1–6.

8. Jeżeli zwrot przysługuje, RAWCRAFT oddaje kwotę rzeczywiście wpłaconą w ciągu 14 dni od otrzymania zgłoszenia lub oświadczenia, tym samym sposobem płatności, chyba że konsument wyraźnie zgodzi się na inny sposób, który nie wiąże się dla niego z kosztami. Rozliczenie uwzględnia saldo już wydane, w granicach dopuszczonych przepisami.

9. Bonusy i dodatki z promocji nie są wpłatą. Przy zwrocie doładowania odpowiadający mu niewykorzystany bonus jest anulowany.

10. Zgłoszenie zwrotu albo oświadczenie o odstąpieniu można wysłać na rawcraft@gmail.com lub pocztą na adres z § 1. Warto podać numer zamówienia i nick. Wzór oświadczenia jest w Załączniku nr 1.

11. Jeżeli płatność za dostarczone doładowanie zostanie cofnięta przez bank lub operatora, RAWCRAFT może do czasu wyjaśnienia sprawy wstrzymać możliwość wydania odpowiadającej jej części salda i przedstawić operatorowi potwierdzenie dostarczenia.

12. Regulamin nie ogranicza praw, które przysługują konsumentowi na podstawie bezwzględnie obowiązujących przepisów, w tym prawa do reklamacji. Postanowienia o konsumencie stosuje się także do osoby fizycznej zawierającej umowę związaną z jej działalnością gospodarczą, jeżeli umowa nie ma dla niej charakteru zawodowego.

§ 10. Reklamacje i zgłaszanie nieprawidłowości

1. Reklamacje dotyczące doładowań na stronie, naliczania bonusów, salda Portfela, błędnych obciążeń oraz zakupów dokonywanych wewnątrz gry Minecraft można zgłaszać na rawcraft@gmail.com lub pisemnie na adres Usługodawcy.

2. W zgłoszeniu warto wskazać nazwę Konta, datę i kwotę transakcji, numer zamówienia, opis problemu oraz preferowany sposób rozwiązania. Brak części danych nie stanowi automatycznie podstawy odmowy przyjęcia reklamacji.

3. Na reklamację konsumenta RAWCRAFT odpowiada w terminie 14 dni od jej otrzymania, z uwzględnieniem skutków prawnych braku odpowiedzi przewidzianych przepisami.

4. W przypadku niezgodności treści cyfrowej lub usługi cyfrowej z umową konsumentowi przysługują odpowiednie ustawowe środki ochrony, w tym żądanie doprowadzenia świadczenia do zgodności z umową, a w określonych sytuacjach obniżenia ceny lub odstąpienia od umowy.

5. Reklamacja i wykonanie praw konsumenta nie mogą same w sobie prowadzić do nałożenia kary moderacyjnej.

6. W razie sporu użytkownik może skorzystać z dostępnych prawnie sposobów pozasądowego rozwiązania sporu, pomocy miejskiego lub powiatowego rzecznika konsumentów oraz sądu właściwego zgodnie z prawem.

§ 11. Dostępność, zmiany techniczne i zakończenie projektu

1. RAWCRAFT dokłada należytej staranności, by świadczone usługi działały prawidłowo, przy czym mogą wystąpić przerwy spowodowane konserwacją, aktualizacjami lub awariami.

2. Administrator może rozwijać mechaniki rozgrywki, zmieniać pluginy, balans, mapy i tryby, jeśli jest to uzasadnione względami technicznymi, bezpieczeństwa lub rozwoju projektu.

3. Reset świata (wipe) może dotyczyć postępów w grze; nie oznacza automatycznie anulowania zakupionych świadczeń, niewykorzystanego salda płatnego ani już przyznanego salda bonusowego na warunkach danej promocji.

4. O istotnych planowanych zmianach wpływających na odpłatne świadczenia RAWCRAFT informuje stosownie do przepisów prawa i warunków zawartych umów.

5. W przypadku zakończenia prowadzenia serwera lub sklepu Administrator poinformuje użytkowników w miarę możliwości z wyprzedzeniem i rozliczy niewykonane świadczenia oraz niewykorzystane przedpłaty zgodnie z prawem.

6. Regulamin nie wyłącza ani nie ogranicza odpowiedzialności Usługodawcy w przypadkach, w których takie ograniczenie jest niedopuszczalne prawnie.

§ 12. Ochrona danych i bezpieczeństwo

1. Administratorem danych osobowych przetwarzanych w związku z RAWCRAFT jest Bartłomiej Motłoch; kontakt: rawcraft@gmail.com.

2. W zakresie niezbędnym do obsługi serwera, kont, płatności, Portfela i reklamacji przetwarzane mogą być: nick i UUID gracza, adres IP, dane techniczne połączenia, adres e-mail, informacje o wpłatach i zamówieniach oraz zapisy zdarzeń bezpieczeństwa.

3. Szczegółowe informacje o celach, podstawach prawnych, odbiorcach i okresach przechowywania danych oraz prawach osób, których dane dotyczą, przedstawia odrębna Polityka Prywatności RAWCRAFT.

4. Strona może wykorzystywać pliki cookies i podobne technologie, z zachowaniem obowiązujących wymogów informacyjnych i dotyczących zgody.

5. Gracz nie powinien przekazywać innym osobom haseł ani kodów zabezpieczających konto. RAWCRAFT nie żąda od użytkownika hasła do jego konta Microsoft.

§ 13. Użytkownicy niepełnoletni

1. RAWCRAFT jest społecznością Minecraft przeznaczoną do korzystania zgodnego z wymaganiami wiekowymi gry i platformy.

2. Osoba nieposiadająca pełnej zdolności do czynności prawnych może dokonywać zakupów w zakresie dopuszczonym przez przepisy prawa; w innych przypadkach wymagana jest odpowiednia zgoda przedstawiciela ustawowego. Składając zamówienie, użytkownik oświadcza, że ma ukończone 18 lat albo zgodę rodzica lub opiekuna na to doładowanie.

3. Zabronione jest dokonywanie płatności przy użyciu cudzego środka płatniczego bez upoważnienia.

4. W przypadku zgłoszenia nieautoryzowanej płatności Administrator podejmuje czynności wyjaśniające i współpracuje z operatorem płatności w zakresie niezbędnym do rozliczenia sprawy.

§ 14. Zmiany regulaminu

1. Regulamin może zostać zmieniony z uzasadnionych powodów, takich jak zmiana prawa, sposobu świadczenia usług, funkcji doładowań, zasad bezpieczeństwa lub wymagań Minecraft. Zmiana zasad bonusów dotyczy nowych doładowań i nie zmniejsza bonusów już prawidłowo przyznanych.

2. Aktualna wersja jest udostępniana bezpłatnie w postaci umożliwiającej pobranie, zachowanie i odtworzenie dokumentu.

3. O istotnych zmianach dotyczących trwających umów użytkownicy są informowani z wyprzedzeniem i w wymaganej prawem formie; zachowują ustawowe prawa związane ze zmianą usług cyfrowych.

4. Zmiany regulaminu nie pozbawiają praw nabytych ani nie działają wstecz w sposób niedozwolony prawem.

§ 15. Postanowienia końcowe

1. Regulamin w wersji 1.6 obowiązuje od 1 stycznia 2027 r. Zmiana dotyczy zasad zwrotów (§ 9), potwierdzenia zakupu na e-mail i zgody rodzica. Doładowania zamówione wcześniej są rozliczane według wersji regulaminu, którą użytkownik wtedy zaakceptował.

2. W sprawach nieuregulowanych mają zastosowanie właściwe przepisy prawa polskiego, w szczególności Kodeksu cywilnego, ustawy o prawach konsumenta i ustawy o świadczeniu usług drogą elektroniczną, w zakresie, w jakim mają zastosowanie do danej relacji.

3. Spory rozstrzygane są przez sądy właściwe zgodnie z przepisami prawa, bez ograniczania uprawnień konsumentów.

4. Jeśli dane postanowienie regulaminu jest sprzeczne z bezwzględnie obowiązującym prawem, stosuje się właściwy przepis prawa bez pozbawiania skuteczności pozostałych postanowień, o ile jest to dopuszczalne.

5. Oficjalnym adresem kontaktowym RAWCRAFT jest rawcraft@gmail.com, a adresem serwera Minecraft: rawcraft.pl.

NOT AN OFFICIAL MINECRAFT SERVER. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.

ZAŁĄCZNIK NR 1
Wzór oświadczenia o odstąpieniu od umowy
Formularz jest fakultatywny i dotyczy przypadków, w których prawo odstąpienia przysługuje (§ 9). Konsument może odstąpić od umowy przez dowolne jednoznaczne oświadczenie, np. wiadomość e-mail.
Adresat: Bartłomiej Motłoch, ul. Stefana Żeromskiego 4/15, 72-200 Nowogard
E-mail: rawcraft@gmail.com
Niniejszym informuję o odstąpieniu od umowy dotyczącej:
..........................................................................................................................
Data zawarcia umowy / data doładowania: ........................................................
Numer zamówienia (jeżeli znany): ....................................................................
Nick Minecraft / UUID (jeżeli dotyczy): ...........................................................
Imię i nazwisko konsumenta: ...........................................................................
Adres e-mail użyty przy zakupie: ......................................................................
Data złożenia oświadczenia: ..............................................................................
Podpis (tylko jeśli formularz jest składany na papierze): ......................................
W przypadku skutecznego odstąpienia RAWCRAFT rozliczy zakup i niewykorzystane saldo płatne z uwzględnieniem korekty niewykorzystanego bonusu promocyjnego oraz obowiązujących przepisów. Podanie numeru zamówienia i nicku jest pomocne, ale nie jest formalnym warunkiem złożenia oświadczenia.
`,

  // PYTANIA I ODPOWIEDZI — skopiuj wpis, aby dodać kolejne pytanie.
  pytania: [
    {
      "dzial": "Pierwsze kroki",
      "pytanie": "Jak dołączyć do serwera RawCraft?",
      "odpowiedz": "Uruchom Minecraft Java Edition, wybierz „Tryb wieloosobowy”, a następnie „Dodaj serwer”. Wpisz adres rawcraft.pl i dołącz do gry. Adres możesz też skopiować przyciskiem „Adres serwera” na stronie głównej."
    },
    {
      "dzial": "Pierwsze kroki",
      "pytanie": "Na jakiej wersji Minecrafta mogę zagrać?",
      "odpowiedz": "Na Minecraft Java Edition od wersji 1.21.6 do 26.4.1. Najlepiej graj na najnowszej. Wersję wybierzesz w launcherze, obok przycisku „Graj”."
    },
    {
      "dzial": "Pierwsze kroki",
      "pytanie": "Jakie tryby ma RawCraft?",
      "odpowiedz": "RawCraft to sieć serwerów. Na Survivalu masz działkę, ekipę, Otchłań i ekonomię. W Duels walczysz 1v1, 2v2 albo każdy na każdego, także w SkyWars, Spleefie i wyścigu na elytrach. Wszystkie tryby, ich stan i terminy edycji zobaczysz na stronie Tryby. Do gry wchodzisz z kompasu w Lobby."
    },
    {
      "dzial": "Pierwsze kroki",
      "pytanie": "Co jest wspólne dla wszystkich trybów?",
      "odpowiedz": "Konto, portfel w złotówkach, RawCoins, znajomi na czacie prywatnym, skrzynka /mailbox i Discord. Pieniądze z gry, rangi płatne, karnet i rankingi każdy tryb ma własne, więc nikt nie przenosi przewagi z jednego trybu do drugiego."
    },
    {
      "dzial": "Pierwsze kroki",
      "pytanie": "Czy mogę rozmawiać głosem z innymi graczami?",
      "odpowiedz": "Tak, na Survivalu i w Duels. Potrzebujesz darmowego moda Simple Voice Chat. Plik dla swojej wersji gry i instrukcję krok po kroku znajdziesz na stronie Czat głosowy. Link jest na dole strony. Bez moda grasz normalnie, tylko nie słyszysz rozmów."
    },
    {
      "dzial": "Pierwsze kroki",
      "pytanie": "Czy mogę zagrać na telefonie lub konsoli?",
      "odpowiedz": "Instrukcje na stronie dotyczą Minecraft Java Edition na komputerze. Możliwość wejścia przez Minecraft Bedrock Edition z telefonu lub konsoli potwierdź na Discordzie administracji przed próbą połączenia."
    },
    {
      "dzial": "Konto gracza",
      "pytanie": "Jak zalogować się na stronie?",
      "odpowiedz": "Otwórz „Twój profil” i wybierz „Kontynuuj z Discordem”. Użyj konta Discord połączonego z Twoim kontem Minecraft. Następnie wejdź na serwer, wpisz /strona i przepisz lub wklej otrzymany kod w formularzu na stronie."
    },
    {
      "dzial": "Konto gracza",
      "pytanie": "Dlaczego kod z /strona nie działa?",
      "odpowiedz": "Kod jest jednorazowy i ważny 5 minut. Pobierz nowy kod w grze i użyj go od razu na stronie. Jeśli problem się powtarza, sprawdź, czy potwierdzasz właściwe konto Discord, i skontaktuj się z administracją. Nie wysyłaj nikomu swojego kodu."
    },
    {
      "dzial": "Konto gracza",
      "pytanie": "Co zobaczę w swoim profilu?",
      "odpowiedz": "Po zalogowaniu zobaczysz swój nick, skin, aktualną rangę, portfel, saldo w grze i czas gry. W profilu znajdziesz też historię doładowań oraz status dostarczenia środków."
    },
    {
      "dzial": "Konto gracza",
      "pytanie": "Dlaczego strona wylogowała moje konto?",
      "odpowiedz": "Sesja na stronie trwa 12 godzin. Jedno konto może mieć jedną aktywną sesję — zalogowanie go w innej przeglądarce wyloguje poprzednią. Aby wrócić do profilu, ponownie potwierdź konto i wpisz nowy kod z /strona."
    },
    {
      "dzial": "Sklep i doładowania",
      "pytanie": "Co kupię na stronie?",
      "odpowiedz": "Na stronie doładujesz portfel gracza kwotą od 1 zł do 500 zł. Wybierz kwotę, podaj nick odbiorcy i adres e-mail, a następnie opłać zamówienie przez PayByLink. Logowanie na stronie nie jest wymagane. Przed płatnością dokładnie sprawdź nick — środki trafią na wskazane konto Minecraft."
    },
    {
      "dzial": "Sklep i doładowania",
      "pytanie": "Czy mogę dostać zwrot za doładowanie?",
      "odpowiedz": "Doładowanie trafia na portfel od razu, dlatego po dostarczeniu nie zwracamy pieniędzy. Przed zapłatą zaznaczasz, że zgadzasz się na to, a potwierdzenie dostajesz na e-mail. Pieniądze oddajemy, gdy doładowanie nie doszło, płatność pobrała się dwa razy albo gdy wymaga tego prawo. Szczegóły są w § 9 regulaminu. Problem zgłoś na rawcraft@gmail.com i podaj numer zamówienia."
    },
    {
      "dzial": "Sklep i doładowania",
      "pytanie": "Jakie metody płatności są dostępne?",
      "odpowiedz": "Doładowania obsługuje PayByLink. Dostępne są BLIK oraz karta płatnicza. Dane potrzebne do zapłaty podajesz na stronie operatora płatności."
    },
    {
      "dzial": "Sklep i doładowania",
      "pytanie": "Jak działa bonus do doładowania?",
      "odpowiedz": "Przy pojedynczym doładowaniu od 100 zł włącznie otrzymujesz dodatkowe 10% środków. Za 100 zł otrzymasz 110 zł w portfelu, za 150 zł — 165 zł, a za 500 zł — 550 zł. Podsumowanie w sklepie pokazuje kwotę wpłaty, bonus i łączną kwotę do otrzymania."
    },
    {
      "dzial": "Sklep i doładowania",
      "pytanie": "Zapłaciłem, ale środki jeszcze nie dotarły. Co zrobić?",
      "odpowiedz": "Po powrocie z PayByLink sprawdź status zamówienia w tej samej przeglądarce. Możesz też zalogować się na konto odbiorcy i otworzyć historię doładowań. Status „Dostarczono” oznacza przekazanie środków na serwer. Jeśli wpłata została pobrana, ale status nie zmienia się, zgłoś problem na Discordzie z numerem zamówienia, nickiem i datą wpłaty. Nie opłacaj ponownie tego samego zakupu."
    },
    {
      "dzial": "Sklep i doładowania",
      "pytanie": "Co oznacza „Oczekuje na płatność” w historii?",
      "odpowiedz": "Zamówienie zostało utworzone, ale strona nie otrzymała jeszcze potwierdzenia wpłaty. Niedokończone zamówienia z tym statusem są ukrywane w Twojej historii po 3 dniach. Samo ukrycie wpisu nie jest anulowaniem ani zwrotem płatności."
    },
    {
      "dzial": "Sklep i doładowania",
      "pytanie": "Czym są promocje portfela (np. Black Friday ×2)?",
      "odpowiedz": "W czasie promocji doładowanie portfela jest mnożone (np. ×1,2: wpłacasz 100 zł, a na portfel trafia 120 zł; ×2: 200 zł) albo dostaje stały dodatek od określonej kwoty (np. +50 zł do każdego doładowania od 100 zł). Promocje mają swój terminarz na cały rok — Walentynki, Wielkanoc, Majówka, Dzień Dziecka, wakacje, powrót do szkoły, Halloween, Black Friday, Mikołajki, Święta i Nowy Rok — i ruszają, gdy któryś tryb gry jest otwarty. Trwającą promocję widać na pasku u dołu strony, na stronie głównej i w sklepie razem z licznikiem do końca. Promocja jest doliczana, gdy serwer potwierdzi wpłatę — opłać zamówienie przed końcem licznika."
    },
    {
      "dzial": "Pierwsze kroki",
      "pytanie": "Co mogę robić w Lobby, zanim wejdę na tryb?",
      "odpowiedz": "W Lobby czeka nieskończony parkour z tablicą rekordów, Koło fortuny (stoi w Lobby — kliknij je raz dziennie za darmo), ukryte prezenty do znalezienia i Skrzynia Lobby, którą otwierasz za RawCoins. Skrzynia losuje efekt Lobby, czasem dorzuca monety, a z szansą 0,003% voucher Premium na 3 dni na Survival."
    },
    {
      "dzial": "Pierwsze kroki",
      "pytanie": "Co to jest skrzynka /mailbox?",
      "odpowiedz": "To Twoja poczta w grze (działa na całej sieci: /mailbox, /poczta, /skrzynka). Trafiają do niej aktualności ze strony, trwające promocje, ważne ogłoszenia (przerwa techniczna, nowa edycja, aktualizacja), rekompensaty, nagrody dzienne do odebrania, wiadomości o sprzedaży na rynku, gdy Cię nie było, oraz przypomnienie o rzeczach czekających w /odbierz po 24 godzinach. Lewy klik otwiera książkę z opisem i linkiem, a prawy od razu wykonuje wskazaną komendę. Nowa wiadomość pojawia się na ekranie jako tytuł."
    },
    {
      "dzial": "Pierwsze kroki",
      "pytanie": "Jak działa parkour w Lobby: serie, punkty i rekordy?",
      "odpowiedz": "Na płytce w Lobby zaczynasz własną trasę. Każdy skok w czasie krótszym niż 2,2 s od poprzedniego buduje serię i podbija mnożnik punktów (do ×3,0). Na actionbarze widzisz skoki, punkty, serię i gracza z topki, którego trzeba pobić. Tablica rekordów liczy skoki, a obok pokazuje najlepsze punkty i najdłuższą serię. Pierwsze 25, 50, 100 i 200 skoków dają jednorazowo RawCoins."
    },
    {
      "dzial": "Sklep i doładowania",
      "pytanie": "Czy dostanę rekompensatę po awarii serwera?",
      "odpowiedz": "Po dłuższej awarii możemy dobrowolnie przyznać rekompensatę, np. RawCoins i godzinę podwójnych RawCoins za grę na trybach. Wpis z opisem (ile, za co i do kiedy) znajdziesz w skrzynce /mailbox. Rekompensata nie zastępuje ustawowych praw konsumenta, a RawCoins nie są częścią płatnego Portfela."
    },
    {
      "dzial": "Pomoc i społeczność",
      "pytanie": "Gdzie sprawdzę wydarzenia na Survivalu?",
      "odpowiedz": "Na stronie głównej otwórz kafelek „Wydarzenia”, aby zobaczyć terminarz. Na Survivalu wpisz /wydarzenia. Przy wydarzeniu sprawdzisz dostępne terminy i jego aktualny stan."
    },
    {
      "dzial": "Pomoc i społeczność",
      "pytanie": "Gdzie zgłosić problem lub gracza?",
      "odpowiedz": "Skontaktuj się z administracją na Discordzie RawCraft. Podaj nick, datę i opis sytuacji. Jeśli możesz, dołącz zrzut ekranu lub nagranie. Nie publikuj haseł, kodów logowania ani pełnych danych karty."
    },
    {
      "dzial": "Pomoc i społeczność",
      "pytanie": "Gdzie znajdę zasady serwera i informacje o danych?",
      "odpowiedz": "Zasady gry i doładowań znajdziesz w Regulaminie. Informacje o przetwarzaniu danych są w Polityce prywatności dostępnej w stopce strony."
    }
  ],

  // WYGLĄD I LICZNIK — wartości podaj w sekundach. Więcej sekund = wolniejszy neon.
  wyglad: {
    obrot_neonu_sekund: 6.5
  },
  licznik_graczy: {
    wlaczony: "tak",
    odswiezanie_sekund: 60
  },

  // NAGŁÓWKI PODSTRON — zwykle nie trzeba tu nic zmieniać.
  podstrony: {
    sklep: {
      tytul: "Sklep serwera",
      opis: "Doładuj portfel i korzystaj ze środków na serwerze."
    },
    regulamin: {
      tytul: "Regulamin serwera",
      opis: "Zasady gry i korzystania z serwera RawCraft."
    },
    pytania: {
      tytul: "Najczęstsze pytania",
      opis: "Wszystko, co warto wiedzieć przed pierwszym wejściem na serwer."
    },
    kontakt: {
      tytul: "Kontakt",
      opis: "Pomoc w grze, sprawy sklepu i kontakt z administracją."
    },
    aktualnosci: {
      tytul: "Aktualności",
      opis: "Ogłoszenia administracji, wydarzenia i zmiany na serwerze."
    }
  }
};
