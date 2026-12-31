/* Opisy wszystkich wydarzeń. Terminy przychodzą z serwera, a zasady są takie same jak w grze (/wydarzenia i /pomoc).
   Po zmianie zasad na serwerze popraw też ten plik. */
(() => {
 'use strict';
 const goals=(what,a,b,c)=>`Trzy cele: ${a}, ${b} i ${c} ${what}. Dostajesz za nie 1, 2 i 3 Klucze Eventowe`;
 const groups=[
  {id:'codzienne',title:'Codzienne wydarzenia',about:'Każdego dnia odbywają się wszystkie cztery, między 8:00 a 21:00. Podczas świąt mają przerwę.'},
  {id:'sezonowe',title:'Wydarzenia sezonowe',about:'Raz w roku, przez 3 dni. Każde ma własne miejsca, potwory i nagrody.'},
  {id:'otchlan',title:'Otchłań',about:'Własny Nether i End serwera, otwierane w wybranych godzinach.'},
  {id:'tydzien',title:'Codziennie i co tydzień',about:'Stałe punkty dnia i tygodnia, dla których warto wejść na serwer.'},
  {id:'zarobek',title:'Dni dobrego zarobku',about:'Serwer kupuje surowce drożej niż zwykle.'},
  {id:'spontaniczne',title:'Bez zapowiedzi',about:'Tych nie ma w planie. Zaczynają się nagle.'}
 ];
 const all=[
  {id:'meteory',group:'codzienne',types:['meteory'],title:'Deszcz Gwiezdnych Odłamków',when:'Codziennie, 1 godzina',about:'Z nieba spadają meteoryty z cennym rdzeniem.',
   steps:['Wpisz /meteory gdzie, a potem /meteory namierz. Strzałka poprowadzi Cię do celu.','Rozbij rdzeń kilofem. Z ametystem w lewej ręce kucnij i kliknij rdzeń, a będzie słabszy.','Pokonaj strażników, którzy go bronią. Najlepiej w kilka osób, bo liczy się pomoc każdego.'],
   rewards:[goals('meteorytów',1,3,6)+'.','Złoty meteoryt jest większy i daje lepszy łup.'],command:'/meteory'},
  {id:'zniwa',group:'codzienne',types:['zniwa'],title:'Obrona Złotych Plonów',when:'Codziennie, 1 godzina',about:'Magiczne pole trzeba zebrać i obronić przed szkodnikami.',
   steps:['Miejsce pola pokaże /wydarzenia status.','Klikaj zboże prawym przyciskiem, aby je zebrać.','Kucnij i kliknij pole belą siana, a ochronisz plony. Uważaj na Stracha na Wróble.'],
   rewards:[goals('punktów za plony',12,35,70)+'.','Im więcej plonów uratujecie, tym lepsza nagroda.'],command:'/zniwa'},
  {id:'wedkowanie',group:'codzienne',types:['wedkowanie'],title:'Tajemnice Głębin',when:'Codziennie, 1 godzina',about:'Na chwilę otwierają się łowiska z rzadkimi rybami.',
   steps:['Miejsca łowisk pokaże /wydarzenia status.','Złap sześć gatunków. Świecący atrament w lewej ręce to przynęta na rzadkie ryby.','Pobij rekord wagi. Swoje ryby zobaczysz w /wedkowanie atlas.'],
   rewards:[goals('punktów za okazy',5,15,40)+'.','Trzy osoby z największą rybą dostają dodatkowo 5, 3 i 1 klucz.'],command:'/wedkowanie'},
  {id:'lowy',group:'codzienne',types:['lowy'],title:'Łowy na Tytanów',when:'Codziennie, 1 godzina',about:'W dziczy pojawia się Tytan w pancerzu. Pokonajcie go razem.',
   steps:['Miejsce Tytana pokaże /wydarzenia status. Weź zbroję, jedzenie i dowolny topór.','Gdy Tytan ma 70% i 35% życia, kucnij i uderz go toporem. Pancerz pęknie na 8 sekund.','Słyszysz dzwon? Odejdź na 6 kratek, bo za 2 sekundy uderzy o ziemię.'],
   rewards:['Klucz Eventowy dla każdego, kto zadał dość obrażeń, nie tylko dla tego, kto dobił.',goals('pokonanych Tytanów',2,6,12)+'.'],command:'/lowy'},

  {id:'zima',group:'sezonowe',types:['zima'],title:'Klątwa Lodowego Króla',when:'23–25 grudnia',about:'Lodowe ołtarze więżą skarby. Odmroź je, zanim wróci król.',
   steps:['Znajdź lodowy ołtarz przez /wydarzenia status i kliknij go prawym przyciskiem.','Pokonaj 3 fale. Kucnij i kliknij ołtarz węglem, a następna fala będzie słabsza.','Otwórz odmrożoną skrzynię. Podczas śnieżycy pojawiają się dodatkowe skarby.'],
   rewards:[goals('oczyszczonych ołtarzy',1,3,6)+'.','Skarb z odmrożonej skrzyni.'],command:'/zima'},
  {id:'wielkanoc',group:'sezonowe',types:['wielkanoc'],title:'Polowanie na Magiczne Jajka',when:'Od Wielkiego Piątku do Niedzieli Wielkanocnej',about:'W trawie leżą jajka, a gdzieś biega Złoty Królik.',
   steps:['Weź darmowy Koszyk Wiosny od Zająca na spawnie.','Zbieraj jajka: małe daje 1, złote 5, a gigantyczne 8. Uważaj na pułapki.','Wymień jajka na klucze u Zająca. Po końcu masz na to 24 godziny.'],
   rewards:['Klucze Eventowe za jajka z koszyka.',goals('jajek',5,15,35)+'.','Koszyk zostaje na pamiątkę.'],command:'/wielkanoc'},
  {id:'lato',group:'sezonowe',types:['lato'],title:'Zaginione Skarby Piratów',when:'19–21 czerwca',about:'Złóż mapę z trzech kawałków i znajdź wrak.',
   steps:['Zbierz trzy różne kawałki mapy. Jeden komplet otwiera jeden wrak.','Masz 5 minut na otwarcie skarbu. Może być pod wodą.','Pokonaj utopce i Kapitana Rozbitków.'],
   rewards:['Klucze za skarb i pokonanego kapitana.',goals('punktów za mapy i skarby',3,7,12)+'.'],command:'/lato'},
  {id:'halloween',group:'sezonowe',types:['halloween'],title:'Nawiedzone Dynie',when:'29–31 października',about:'Cukierek, psikus albo Bezgłowy Jeździec. Nigdy nie wiadomo.',
   steps:['Miejsca dyń pokaże /wydarzenia status. Kliknij dynię prawym przyciskiem.','Zwykły klik jest bezpieczniejszy. Kucnij i kliknij: większe ryzyko i większa nagroda.','Gdy z dyni wyjdzie Bezgłowy Jeździec, pokonaj go razem z duchami.'],
   rewards:[goals('punktów za dynie i duchy',3,8,18)+'.','Łup z dyni i nagroda za Jeźdźca.'],command:'/halloween'},

  {id:'otchlan',group:'otchlan',types:['otchlan'],title:'Otchłań: Nether, End i Smok',when:'W wybranych godzinach',about:'28 rodzajów budowli, zagadki i podziemia, cztery miasta, władcy i sześć Smoków.',
   steps:['Zbuduj portal z obsydianu. Trafisz do bezpiecznego azylu na wyspie.','Znajdź budowlę, kliknij główną skrzynię, pokonaj fale strażników i ich władcę.','Zrób Amulet, uruchom rytuał przy ołtarzu i obroń go. Otworzy się brama do Endu.','Rozbij cztery pieczęcie i pokonajcie Smoka Otchłani.'],
   rewards:['Rzadkie zaklęcia, netheryt i części Zbroi Piekieł.','Za Smoka: łuski, Esencje, Gwiazda Netheru i klucz dla każdego, kto pomógł.','Najlepszy gracz dostaje Jajo Smoka na swoją działkę.'],command:'/otchlan'},

  {id:'noc',group:'tydzien',types:['noc'],title:'Noc zleceń',when:'Codziennie od 22:00 do 6:00',about:'Co 2 godziny inny mieszkaniec spawnu płaci więcej.',
   steps:['Sprawdź w planie, kto płaci więcej o tej godzinie.','Przyjmij u niego zlecenie na spawnie.','Dokończ je nawet rano. Bonus zostaje do końca zlecenia.'],
   rewards:['1,5 raza więcej pieniędzy za zlecenie.','Punkty karnetu od 1,5 raza na początku nocy do 3 razy nad ranem.'],command:'/zlecenie'},
  {id:'strefa',group:'tydzien',types:['strefa'],title:'Wojna o Strefę',when:'Piątek, 18:00–23:00',about:'Walka działek o miejsce obok spawnu. Punkty liczą się podwójnie.',
   steps:['Należysz do działki? Wejdź z ekipą do Strefy obok spawnu.','Strefę trzyma strona, która ma w niej więcej graczy. Sojusznicy liczą się razem.','Punkty wpadają co 10 sekund przez cały tydzień, a w piątek wieczorem podwójnie.'],
   rewards:['Trzy najlepsze działki tygodnia: 300, 200 i 100 $ dla każdej osoby z ekipy.','Trzeba zdobyć co najmniej 30 punktów.'],command:'/strefa'},
  {id:'podsumowanie',group:'tydzien',types:['podsumowanie'],title:'Podsumowanie tygodnia',when:'Niedziela, 20:00',about:'Najlepsi gracze, największy napad i rekordy tygodnia.',
   steps:['Zajrzyj na Discorda w niedzielę o 20:00.','Swoje miejsce sprawdzisz w grze w /topki.'],
   rewards:['Miejsce w podsumowaniu, które widzi cały serwer.'],command:'/topki'},

  {id:'rotacja',group:'zarobek',types:['rotacja','skup'],title:'Rotacja skupu',when:'Co 2–3 dni nowa lista',about:'Serwer kupuje na raz 22 surowce po dobrej cenie.',
   steps:['Wpisz /sklep i kliknij „Rotacja skupu”.','Sprawdź, co jest na liście i ile za to dostaniesz.','Sprzedaj, zanim skończy się limit. Jest limit dla Ciebie i dla całego serwera.'],
   rewards:['Od 5 do 10 razy więcej za sztukę niż w AutoSprzedawcy.'],command:'/sklep'},
  {id:'boost',group:'zarobek',types:['boost'],title:'Boost skupu',when:'1 godzina w każdej rotacji',about:'Jeden surowiec z listy ma na chwilę wyższą cenę.',
   steps:['Sprawdź w planie, jaki surowiec i o której.','Przygotuj zapas w ekwipunku.','Sprzedaj go w /sklep. W tym czasie nie masz limitu sztuk.'],
   rewards:['Cena wyższa nawet o 30%.','Wspólna pula to 5 000 $. Gdy się skończy, boost też się kończy.'],command:'/sklep'},

  {id:'klucze',group:'tydzien',types:['deszcz-kluczy'],title:'Deszcz kluczy',when:'6 razy dziennie, codziennie o innych godzinach',about:'Przez 10 minut klucze spadają z nieba na spawn.',
   steps:['Sprawdź godzinę w planie albo na pasku u góry ekranu i wejdź na /spawn.','Podejdź do klucza albo go kliknij. Od razu trafi do ekwipunku.','Zostań do końca. W ostatniej minucie spada ich najwięcej.'],
   rewards:['Prawie zawsze Klucz Zwykły. Z jednego deszczu zbierzesz najwyżej 3, a dziennie 4.','Bardzo rzadko Klucz Specjalny.'],command:'/spawn'},
  {id:'zabojstwa',group:'spontaniczne',types:['zabojstwa'],title:'Kontrakty Łowców',when:'Gdy uruchomi je administracja',about:'Dostajesz cel i polujesz na innego gracza.',
   steps:['Dołączasz sam, po walce z graczem poza spawnem.','/zabojstwa kontrakt pokazuje, kogo pokonać. Wygrane z rzędu dają więcej.','Nie chcesz grać? Wpisz /zabojstwa opusc.'],
   rewards:[goals('pokonanych graczy',3,8,18)+'.','Pokonywanie ciągle tej samej osoby się nie liczy.'],command:'/zabojstwa'}
 ];
 window.RawCraftEventGuides=Object.freeze({groups,all});
})();
