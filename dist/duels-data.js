/* RawCraft Duels: kategorie, mapy, klasy, rangi i cennik. Ten spis pochodzi z pluginu (RawCore-Duels, WebFeedTest z -Dstrona=plik)
   i sluzy, zanim serwer trybu pierwszy raz przysle swoje dane. Potem strona pokazuje to, co naprawde jest na serwerze. */
((root)=>{
 'use strict';
 const about={
 categories:[
  {"id":"classic","title":"Classic","about":"Miecz, wędka, łuk i złote jabłka. Wszystkiego po trochu.","open":true},
  {"id":"sword","title":"Sword","about":"Tylko miecz i zbroja. Liczy się ruch i dobre trafienia.","open":true},
  {"id":"axe","title":"Axe","about":"Topór przeciw tarczy. Rozbij obronę i trafiaj mocno.","open":true},
  {"id":"uhc","title":"UHC","about":"Życie nie wraca samo. Leczą tylko złote jabłka, a bloki, woda i lawa są w grze.","open":true},
  {"id":"crystal","title":"Crystal PvP","about":"Obsydian, kryształy i totemy. Najszybsza walka na serwerze.","open":true},
  {"id":"netherite","title":"Netherite","about":"Netheryt i mikstury. Pilnuj leczenia i efektów.","open":true},
  {"id":"bow","title":"Bow","about":"Walka z dystansu. Chowaj się, celuj i nie stój w miejscu.","open":true},
  {"id":"smp","title":"SMP PvP","about":"Jak na serwerze survival: miecz, topór, tarcza, perły i pajęczyny.","open":true},
  {"id":"klasy","title":"Klasy","about":"Każda klasa ma swój zestaw i umiejętność. Wybierz styl, który Ci pasuje.","open":true},
  {"id":"sumo","title":"Sumo","about":"Same pięści, bez zbroi. Wypchnij rywala z areny. Wygrywa, kto pierwszy weźmie 2 rundy.","open":true},
  {"id":"creeper","title":"Creeper","about":"Stawiaj creepery i odbijaj je mieczem w rywala. Przed wybuchem chroni tarcza i bruk.","open":true},
  {"id":"skywars","title":"SkyWars","about":"Wyspy w chmurach. Otwieraj skrzynie, buduj mosty i zostań ostatni.","open":true},
  {"id":"elytra","title":"Skrzydła","about":"Walka w locie: elytra, rakiety, łuk i miecz nad miastem w chmurach.","open":true},
  {"id":"wyscig","title":"Wyścig","about":"Leć na elytrze przez złote pierścienie. Kto pierwszy przeleci ostatni, wygrywa.","open":true},
  {"id":"spleef","title":"Spleef","about":"Wykop śnieg spod nóg rywala. Nikt nie traci życia, ale kto spadnie, odpada.","open":true},
  {"id":"mace","title":"Mace","about":"Buzdygan i ładunki wiatru. Im wyżej wyskoczysz, tym mocniej uderzysz.","open":true},
  {"id":"mosty","title":"Mosty","about":"Przejdź mostem i wskocz do bramki rywala. Wygrywa, kto pierwszy zdobędzie 3 punkty.","open":true}
 ],
 maps:[
  {"id":"cytadela","title":"Zaginiona Cytadela","about":"Dziedziniec zamku, który odzyskał las. Osłony przy studni i na murach.","open":true},
  {"id":"kuznia","title":"Piekielna Kuźnia","about":"Kuźnia w głębi Netheru. Pod kratami płynie lawa, a wielkie kowadło dzieli arenę na pół.","open":true},
  {"id":"swiatynia","title":"Szmaragdowa Świątynia","about":"Świątynia w dżungli. Środek stoi wyżej, a kolumny i niskie mury dają osłonę.","open":true},
  {"id":"twierdza","title":"Lodowa Twierdza","about":"Zamek z lodu o zmierzchu. Śnieżne barykady chronią przed strzałami, środek jest otwarty.","open":true},
  {"id":"pradawni","title":"Miasto Pradawnych","about":"Ruiny pod ziemią przy świetle dusz. Brama w środku dzieli pole walki, przejdziesz przez nią i obok niej.","open":true},
  {"id":"tytani","title":"Pustynia Tytanów","about":"Kości giganta przed złotym miastem. Dużo miejsca, a żebra i ruiny dają osłonę przed łukiem.","open":true},
  {"id":"obloki","title":"Kraina Obłoków","about":"Wyspy nad chmurami połączone mostami. Kto spadnie, ten przegrywa, więc uważaj na odrzut.","open":true},
  {"id":"krysztal","title":"Kryształowa Otchłań","about":"Jaskinia świecących kryształów. Równe dno i obsydian w środku, dobre miejsce na Crystal PvP.","open":true},
  {"id":"dojo","title":"Dojo Świtu","about":"Sumo nad stawem. Ring ze słomianą krawędzią, a dookoła kwitną wiśnie.","open":true},
  {"id":"wulkan","title":"Serce Wulkanu","about":"Sumo na ośmiokątnej płycie nad jeziorem lawy, we wnętrzu wulkanu.","open":true},
  {"id":"kra","title":"Lodowa Kra","about":"Sumo na krze. Środek jest ze śniegu, a brzeg z lodu, więc na krawędzi się ślizgasz.","open":true},
  {"id":"archipelag","title":"Archipelag","about":"Osiem wysp z domkami i wielka wyspa z latarnią pośrodku.","open":true},
  {"id":"pustka","title":"Ruiny Pustki","about":"Wyspy z kamienia Kresu, purpurowe wieże i portal pośrodku.","open":true},
  {"id":"wieze","title":"Podniebne Wieże","about":"Osiem wież nad doliną, latające wyspy i łuki, przez które można przelecieć.","open":true},
  {"id":"przelecz","title":"Przełęcz Smoka","about":"Trasa z pierścieniami dookoła gór i do świątyni w środku doliny.","open":true},
  {"id":"lodowiec","title":"Śnieżna Wieża","about":"Trzy piętra śniegu w lodowej wieży. Pod ostatnim jest przepaść.","open":true},
  {"id":"mosty","title":"Most Dwóch Królestw","about":"Dwie twierdze nad przepaścią i jeden most. Bramka rywala jest za jego murem.","open":true},
  {"id":"dolina","title":"Dolina Królów","about":"Wielka pustynna dolina: ruiny miasta, oaza i posągi królów. Dużo miejsca na manewry.","open":true},
  {"id":"bastion","title":"Nocny Bastion","about":"Obozy dwóch armii, fosa i rozbity bastion na środku. Walka przy pochodniach.","open":true}
 ],
 classes:[
  {"id":"wojownik","title":"Wojownik","about":"Równy we wszystkim. Dobry na początek.","ability":"Okrzyk bojowy","effect":"Szybkość I na 5 s","level":0,"price":0},
  {"id":"rycerz","title":"Rycerz","about":"Ciężka zbroja i tarcza. Wytrzyma najwięcej.","ability":"Mur","effect":"Odporność I na 4 s","level":0,"price":0},
  {"id":"lucznik","title":"Łucznik","about":"Trzyma wroga daleko i trafia z łuku.","ability":"Odskok","effect":"Skok do tyłu","level":0,"price":0},
  {"id":"berserker","title":"Berserker","about":"Topór i szał. Im dłużej walczy, tym groźniejszy.","ability":"Szał","effect":"Siła I na 5 s, ale dostajesz o 20% więcej obrażeń","level":0,"price":0},
  {"id":"zabojca","title":"Zabójca","about":"Szybki i cichy. Wpada, uderza i znika.","ability":"Skok cienia","effect":"Skok do przodu","level":5,"price":4000},
  {"id":"straznik","title":"Strażnik","about":"Panuje nad polem walki i odpycha wrogów.","ability":"Fala","effect":"Odrzuca wrogów w promieniu 5 bloków","level":10,"price":6000},
  {"id":"alchemik","title":"Alchemik","about":"Walczy miksturami i leczy się w walce.","ability":"Eliksir","effect":"Leczy 3 serca w 4 s","level":15,"price":8000},
  {"id":"lowca","title":"Łowca","about":"Kusza i sieć. Łapie wroga i nie puszcza.","ability":"Sieć","effect":"Rzuca sieć: trafiony wróg jest wolniejszy przez 3 s","level":20,"price":10000}
 ],
 tiers:[
  {"id":"braz","title":"Brąz","from":0},
  {"id":"srebro","title":"Srebro","from":900},
  {"id":"zloto","title":"Złoto","from":1100},
  {"id":"platyna","title":"Platyna","from":1300},
  {"id":"diament","title":"Diament","from":1500},
  {"id":"mistrz","title":"Mistrz","from":1700},
  {"id":"legenda","title":"Legenda RawCraft","from":2000}
 ],
 placements:10,
 shop:{"pass":3000,"ranks":[{"id":"premium","title":"Premium","week":500,"edition":4000,"passDiscount":20},{"id":"premiumplus","title":"Premium Plus","week":1000,"edition":8000,"passDiscount":50},{"id":"premiumpro","title":"Premium Pro","week":2000,"edition":12000,"passDiscount":100}]}
 };
 /** Listy bez podzialu na kategorie: klucz, nazwa, co znaczy liczba. */
 const boards=[{id:'week',title:'Tydzień',unit:'pkt',about:'Punkty za walki od poniedziałku do niedzieli.'},{id:'streak',title:'Serie',unit:'z rzędu',about:'Najdłuższa seria wygranych w tej edycji.'},{id:'kills',title:'Pokonani',unit:'pokonanych',about:'Ilu przeciwników pokonał gracz.'},{id:'winrate',title:'Wygrane',unit:'%',about:'Ile walk na sto kończy się wygraną.'},{id:'level',title:'Poziom',unit:'poziom',about:'Poziom konta. Zostaje na zawsze.'}];
 const tier=(rating,list=about.tiers)=>list.reduce((best,one)=>rating>=one.from?one:best,list[0]);
 root.RawCraftDuels={about,boards,tier};
})(typeof window==='object'?window:globalThis);
