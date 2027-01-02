/* Opisy i grafiki trybow. Stan, gracze, edycja i terminy zawsze przychodza z serwera. Tryb, ktorego tu nie ma, tez sie pokaze:
   dostanie ogolna grafike i opis wpisany w RAWCRAFT Control. Zasady sa takie same jak w grze (/pomoc); po zmianie popraw tez ten plik. */
((root)=>{
 'use strict';
 const modes={
  survival:{art:'survival',page:'/survival',about:'Zajmij działkę, rozwijaj ją z ekipą, zarabiaj i wyprawiaj się do Otchłani po najlepszy łup.',tags:['Działki','Otchłań','Ekonomia']},
  duels:{art:'duels',page:'/duels',about:'Pojedynki, SkyWars i walki na elytrach. Graj 1v1, 2v2 albo w ośmiu, każdy na każdego.',tags:['1v1, 2v2 i FFA','SkyWars','Skrzydła','Ranking']}
 };
 const states={
  PUBLICZNY:{title:'Otwarty',tone:'on',text:'Wejdź na sieć i wybierz ten tryb w kompasie Lobby.'},
  PRZYGOTOWANIA:{title:'W przygotowaniu',tone:'wait',text:'Jeszcze nie ma startu. Termin podamy tutaj i na Discordzie.'},
  BETA:{title:'Beta',tone:'wait',text:'Na razie wchodzą tylko testerzy.'},
  PRZERWA:{title:'Przerwa techniczna',tone:'off',text:'Zaraz wracamy. Poczekaj w Lobby.'},
  ZAMKNIETY:{title:'Zamknięty',tone:'off',text:'Teraz nie można wejść. O otwarciu napiszemy na Discordzie.'},
  URUCHAMIANIE:{title:'Uruchamia się',tone:'wait',text:'Serwer startuje. Wejdziesz za chwilę.'},
  RESTART:{title:'Restart',tone:'wait',text:'Serwer startuje od nowa. Poczekaj chwilę w Lobby.'},
  NIEDOSTEPNY:{title:'Niedostępny',tone:'off',text:'Serwer chwilowo nie działa. Już nad tym pracujemy.'}
 };
 const unknown={title:'Brak danych',tone:'none',text:'Nie mamy teraz informacji z serwera. Spróbujemy znowu za chwilę.'};
 // ---- /survival -----------------------------------------------------------------------------------------------------------------------
 const survival={
  steps:[['Wejdź na serwer','Wpisz adres rawcraft.pl w Minecraft Java i zaloguj się w Lobby.'],['Kliknij kompas','Wybierz Survival. Trafisz na spawn.'],['Zajmij działkę','Wpisz /dzialka wolne, a pomożemy Ci znaleźć wolny teren.']],
  sections:[
   {id:'dzialki',title:'Działki i ulepszenia',image:'dzialka',alt:'Urządzenia postawione na działce',about:'Twój teren jest chroniony, a razem z ekipą robisz z niego małą fabrykę.',points:['Generatory i Stoniarka wydobywają surowce, gdy robisz coś innego.','Magazyn trzyma wszystko w jednym miejscu, a AutoSprzedawca zamienia to w pieniądze.','Za ulepszenia i osadę działka dostaje punkty i jedną z ośmiu rang.','Zaproś znajomych i daj każdemu takie prawa, jakie chcesz.'],command:'/dzialka'},
   {id:'otchlan',title:'Otchłań i End',image:'galeria-azyl',alt:'Azyl w Otchłani nad morzem lawy',about:'Własny Nether i End serwera: 28 rodzajów budowli, cztery miasta, władcy i sześć Smoków.',points:['Zbuduj portal z obsydianu, gdy Otchłań jest otwarta. Trafisz do bezpiecznego azylu.','W budowli pokonaj strażników i władcę, a otworzysz główną skrzynię. Dwie inne są ukryte.','Im dalej od azylu, tym trudniej i tym lepszy łup.','Rytuał przy ołtarzu otwiera Wrota Endu. Tam czeka Smok.'],command:'/otchlan',more:['Kiedy otwarte?','/plan']},
   {id:'ekonomia',title:'Ekonomia',about:'Pieniądze zarabiasz grą. Nie kupisz ich za złotówki.',points:['Skup kupuje 22 surowce po dobrej cenie. Lista zmienia się co 2–3 dni.','AutoSprzedawca sprzedaje urobek z działki, także gdy Cię nie ma.','Na /ah wystawisz swoje przedmioty innym graczom.','Trzy razy w tygodniu jeden dział sklepu jest tańszy o 20–30%.'],command:'/sklep'},
   {id:'zlecenia',title:'Zlecenia NPC',about:'Drwal, Farmer, Górnik, Kowal, Kartograf i Wędkarz czekają na spawnie i mają dla Ciebie pracę.',points:['Kliknij mieszkańca, przyjmij zlecenie i przynieś mu to, o co prosi.','Dostajesz pieniądze i punkty karnetu.','Od 22:00 do 6:00 jeden z nich płaci 1,5 raza więcej.'],command:'/zlecenie'},
   {id:'wydarzenia',title:'Wydarzenia',about:'Codziennie cztery duże wydarzenia, sześć deszczów kluczy, a w piątki Wojna o Strefę.',points:['Meteoryty, żniwa, wędkowanie i łowy na Tytanów odbywają się między 8:00 a 21:00.','Święta, lato i Halloween mają własne wydarzenia.','Godziny na cały tydzień są w planie.'],command:'/wydarzenia',more:['Zobacz plan','/plan']},
   {id:'skrzynie',title:'Skrzynie',about:'Siedem skrzyń na spawnie. Przy każdej nagrodzie widać jej szansę.',points:['Klucze dostajesz za grę: wydarzenia, karnet, kalendarz i strefę AFK.','Możesz też zagrać w Walkę Skrzyń. Płacisz tylko swoim kluczem.','Samo oglądanie nagród nic nie kosztuje.'],command:'/skrzynie'},
   {id:'karnet',title:'Przepustka edycyjna',about:'50 poziomów nagród na całą edycję. Punkty wpadają za zwykłą grę.',points:['Darmowa ścieżka jest dla każdego.','Ścieżka premium daje drugą nagrodę na poziomach. Cenę zobaczysz w grze przed zakupem.','Po poziomie 50 dalej zdobywasz klucze.'],command:'/karnet'},
   {id:'wojny',title:'Wojny i napady',about:'Lubisz walkę? Twoja działka może rywalizować z innymi.',points:['Wojna działek to walka 3 na 3 przez 15 minut. Zaczyna się, gdy obie strony się zgodzą.','Wojna o Strefę trwa cały tydzień, a w piątek wieczorem punkty liczą się podwójnie.','Wytrychem okradniesz magazyn innej działki. Po napadzie działka odpoczywa, a każdy następny zabiera mniej.'],command:'/napad'},
   {id:'przedmioty',title:'Przedmioty specjalne',image:'przedmioty',alt:'Przedmioty specjalne z Otchłani',about:'Broń, narzędzia i zbroje z własnym wyglądem i działaniem. Nie ma ich w zwykłym Minecrafcie.',points:['Część zrobisz w stole, część wypada z władców i skrzyń.','/crafting pokaże układ i policzy, czego Ci brakuje.','Zbroje zbierasz w zestawy. Pełny zestaw daje dodatkową moc.'],command:'/przedmioty'}
  ],
  gallery:[['galeria-azyl','Azyl nad morzem lawy'],['galeria-miasto-piglinow','Miasto Piglinów'],['galeria-miasto-czarodziejow','Miasto Czarodziejów'],['galeria-miasto-kowali','Miasto Kowali'],['galeria-miasto-umarlych','Miasto Umarłych'],['galeria-ulica','Główna ulica miasta'],['galeria-behemot','Jama Behemota'],['galeria-end','End: wyspa Smoka i cztery mosty']]
 };
 // ---- /sklep: na co wydasz wspolny portfel ------------------------------------------------------------------------------------------------
 const shop={survival:{title:'ItemShop na Survivalu',text:'Otwórz /itemshop albo podejdź do ItemShopu na spawnie. Cena jest zawsze widoczna przed zakupem.',items:['Rangi Premium, Premium Plus i Premium Pro','Klucze i zestawy kluczy do skrzyń','Ścieżka premium karnetu','Dodatki do gry']}};
 // ---- /pomoc ------------------------------------------------------------------------------------------------------------------------------
 const help=[
  ['Nie mogę wejść na serwer',['Sprawdź adres: rawcraft.pl. Gra musi być w wersji Java, od 1.21.6 do 26.4.1.','Zobacz na stronie Tryby, czy serwer jest otwarty. Podczas przerwy poczekaj w Lobby.','Zamknij grę i uruchom ją jeszcze raz. Jeśli dalej nie działa, napisz na Discordzie, co pokazuje ekran.']],
  ['Lobby nie wpuszcza mnie do trybu',['Przeczytaj wiadomość na czacie. Mówi, czy tryb jest zamknięty i kiedy się otworzy.','W Becie grają tylko testerzy. Zgłosić możesz się na Discordzie.','Podczas restartu poczekaj około minuty i kliknij kompas jeszcze raz.']],
  ['Nie pamiętam hasła',['Masz konto połączone z Discordem? Wpisz w Lobby /ustawhaslo. Kod przyśle Ci nasz bot.','Nie masz połączonego konta? Napisz do administracji na Discordzie. Nikt z ekipy nie poprosi Cię o hasło.']],
  ['Doładowanie nie doszło',['Środki zwykle są w portfelu po kilku minutach od wpłaty.','Zaloguj się na stronie i otwórz profil. Przy zamówieniu zobaczysz, co się z nim dzieje.','Nadal nic? Napisz na Discordzie i podaj nick oraz numer zamówienia. Nie wysyłaj danych karty ani hasła do banku.']],
  ['Nie widzę ikon i modeli serwera',['Przy wejściu zgódź się na paczkę zasobów.','Kliknęło Ci się „Nie”? Na liście serwerów wybierz Edytuj i ustaw Paczki zasobów: Włączone.','Wejdź na serwer jeszcze raz.']],
  ['Nie słychać czatu głosowego',['Potrzebujesz moda Simple Voice Chat w wersji dla swojej gry. Instrukcja jest na stronie Czat głosowy.','W grze naciśnij V i sprawdź, czy mikrofon jest dobrze wybrany.','Głos działa na trybach, a nie w Lobby.']],
  ['Zgubiły się moje przedmioty',['Na Survivalu po śmierci rzeczy są w główce w miejscu, gdzie zginąłeś. W Duels niczego nie tracisz.','Sprawdź też /odbierz. Trafia tam wszystko, czego serwer nie mógł Ci dać od razu.','Jeśli to błąd, zapisz godzinę i miejsce, a potem wpisz /helpop.']]
 ];
 root.RawCraftModes={modes,states,unknown,survival,shop,help};
})(typeof window==='object'?window:globalThis);
