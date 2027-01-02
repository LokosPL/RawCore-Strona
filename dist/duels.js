/* Podstrona /duels: stan trybu, rankingi, profile graczy, mapy, klasy, cennik i kalendarz edycji. Dane przychodza z serwera Duels. */
(()=>{
 'use strict';
 const base=window.RawCraftDuels;if(!base)return;
 const safe=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const number=new Intl.NumberFormat('pl-PL'),zl=grosze=>number.format(grosze/100)+' zł',day=new Intl.DateTimeFormat('pl-PL',{timeZone:'Europe/Warsaw',day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'});
 let data={...base.about,status:'soon',state:null,online:0,fights:0,edition:0,opensAt:0,endsAt:0,tops:{},updatedAt:null},loadedAt=0,request=null,timer=0,pick={board:'week',team:'1v1',all:false},profile=null;
 const image=(name,alt,size,lazy=true)=>`<img src="assets/duels/${name}${/-v\d+$/.test(name)?'':'-v1'}.webp" alt="${safe(alt)}" width="${size[0]}" height="${size[1]}"${lazy?' loading="lazy"':''} decoding="async">`;
 const known={kategoria:new Set(base.about.categories.map(c=>c.id)),mapa:new Set(base.about.maps.map(m=>m.id)),klasa:new Set(base.about.classes.map(c=>c.id)),ranga:new Set(base.about.tiers.map(t=>t.id)),sklep:new Set(base.about.shop.ranks.map(r=>r.id))};
 const art=(kind,id,alt,size=[112,112])=>known[kind].has(id)?image(kind+'-'+id,alt,size):'<span class="duels-noart" aria-hidden="true">⚔</span>';
 const boardKey=()=>base.boards.some(b=>b.id===pick.board)?pick.board:pick.board+'_'+pick.team;
 const category=id=>data.categories.find(c=>c.id===id);
 const tierOf=rating=>base.tier(rating,data.tiers);

 // ---- stan i edycja ---------------------------------------------------------------------------------------------------------
 function state(){
  const shared=window.RawCraftModesPage?.status('duels');if(shared)return shared;
  const now=Date.now();
  if(data.opensAt>now)return{tone:'wait',title:'Start '+day.format(data.opensAt),text:'Wejście otworzy się samo o tej godzinie.'};
  if(data.endsAt&&data.endsAt<=now)return{tone:'wait',title:'Edycja zakończona',text:'Rankingi są zamknięte. Termin następnej edycji podamy tutaj.'};
  if(data.status==='soon')return{tone:'wait',title:'Tryb w przygotowaniu',text:'Termin startu podamy na tej stronie i na Discordzie.'};
  if(data.status==='stale'||data.state==='UNAVAILABLE')return{tone:'off',title:'Serwer jest teraz wyłączony',text:'Rankingi poniżej są z ostatniej chwili, gdy działał.'};
  if(data.state==='MAINTENANCE')return{tone:'off',title:'Trwa przerwa techniczna',text:'Zaraz wracamy.'};
  if(data.state!=='ALLOWED')return{tone:'wait',title:'Prace przed startem',text:'Na razie wchodzą testerzy i administracja.'};
  return{tone:'on',title:'Otwarte. Wbijaj!',text:'Wejdź na serwer i wybierz Duels w kompasie Lobby.'};
 }
 function statusBox(){
  const now=state(),shared=window.RawCraftModesPage?.status('duels'),facts=[['W Duels',Number.isInteger(shared?.players)?number.format(shared.players):data.status==='live'?number.format(data.online):'—'],['Trwa walk',data.status==='live'?number.format(data.fights):'—'],['Edycja',shared?.edition||data.edition?'#'+(shared?.edition||data.edition):'—']];
  return `<div class="duels-state duels-state--${now.tone}"><span class="duels-dot" aria-hidden="true"></span><div><strong>${safe(now.title)}</strong><p>${safe(now.text)}</p></div></div><dl class="duels-facts">${facts.map(([name,value])=>`<div><dt>${name}</dt><dd>${safe(value)}</dd></div>`).join('')}${(shared?.term||[]).map(([name,value])=>`<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
 }

 // ---- rankingi --------------------------------------------------------------------------------------------------------------
 function tabs(){
  const button=(id,title)=>`<button type="button" data-duels-board="${safe(id)}" aria-pressed="${pick.board===id}">${safe(title)}</button>`;
  return `<div class="duels-tabs" role="group" aria-label="Lista">${base.boards.map(b=>button(b.id,b.title)).join('')}</div><div class="duels-tabs" role="group" aria-label="Kategoria">${data.categories.filter(c=>c.id!=='skywars').map(c=>button(c.id,c.title)).join('')}</div>${category(pick.board)?`<div class="duels-tabs duels-tabs--small" role="group" aria-label="Skład">${['1v1','2v2'].map(team=>`<button type="button" data-duels-team="${team}" aria-pressed="${pick.team===team}">${team}</button>`).join('')}</div>`:''}`;
 }
 function table(){
  const board=base.boards.find(b=>b.id===pick.board),rows=data.tops[boardKey()]||[],shown=pick.all?rows:rows.slice(0,10),unit=board?board.unit:'pkt';
  const about=board?board.about:category(pick.board)?.about||'';
  if(!rows.length)return `<p class="duels-about">${safe(about)}</p><div class="duels-empty">${image('pucharek','',[360,360])}<div><strong>Pierwsze miejsce jest wolne</strong><p>${board?'Lista zapełni się po pierwszych walkach.':`Na listę trafiasz po ${data.placements} walkach rankingowych w tej kategorii.`}</p></div></div>`;
  return `<p class="duels-about">${safe(about)}</p><div class="duels-table-wrap"><table class="duels-table"><thead><tr><th scope="col">Miejsce</th><th scope="col">Gracz</th>${board?'':'<th scope="col">Ranga</th>'}<th scope="col">${board?safe(board.title):'Punkty'}</th><th scope="col">Wygrane</th></tr></thead><tbody>${shown.map((row,i)=>{const tier=board?null:tierOf(row[1]);return `<tr${i<3?` class="duels-place-${i+1}"`:''}><td>${i+1}</td><th scope="row"><button type="button" class="duels-nick" data-duels-player="${safe(row[0])}">${safe(row[0])}</button></th>${tier?`<td><span class="duels-tier" title="${safe(tier.title)}">${art('ranga',tier.id,'',[28,28])}${safe(tier.title)}</span></td>`:''}<td><strong>${number.format(row[1])}</strong> ${unit==='%'?'%':`<small>${safe(unit)}</small>`}</td><td>${number.format(row[2])} <small>z ${number.format(row[3])}</small></td></tr>`;}).join('')}</tbody></table></div>${rows.length>10?`<button type="button" class="button duels-more" data-duels-all>${pick.all?'Pokaż tylko 10':'Pokaż wszystkich: '+rows.length}</button>`:''}`;
 }

 // ---- profil ----------------------------------------------------------------------------------------------------------------
 function profileBox(){
  if(!profile)return '<p class="duels-hint">Wpisz nick albo kliknij gracza na liście.</p>';
  if(profile.loading)return '<p class="duels-hint">Szukam gracza…</p>';
  if(profile.error)return `<p class="duels-hint duels-hint--bad">${safe(profile.error)}</p>`;
  const p=profile.value,games=p.wins+p.losses,best=Object.entries(p.ratings).filter(([,v])=>v[1]>=data.placements).sort((a,b)=>b[1][0]-a[1][0]),rank=data.shop.ranks.find(r=>r.id===p.rank),facts=[['Poziom',p.level],['Wygrane',p.wins],['Przegrane',p.losses],['Procent wygranych',games?Math.round(p.wins*100/games)+'%':'—'],['Pokonani',p.kills],['K/D',p.deaths?number.format(Math.round(p.kills*100/p.deaths)/100):number.format(p.kills)],['Celność',p.accuracy<0?'—':p.accuracy+'%'],['Najlepsza seria',p.streak]];
  const places=Object.entries(p.places).sort((a,b)=>a[1]-b[1]).slice(0,4).map(([key,place])=>{const board=base.boards.find(b=>b.id===key),[id,team]=key.split('_');return `<li><b>#${place}</b> ${safe(board?board.title:(category(id)?.title||id)+' '+team)}</li>`;}).join('');
  return `<article class="duels-profile"><header>${best.length?art('ranga',tierOf(best[0][1][0]).id,tierOf(best[0][1][0]).title):image('rycek-v2','',[112,112])}<div><h3>${safe(p.name)}</h3><p>${p.title?`<span>${safe(p.title)}</span>`:''}${rank?`<span class="duels-paid">${safe(rank.title)}</span>`:''}${best.length?`<span>${safe(tierOf(best[0][1][0]).title)}</span>`:'<span>Jeszcze bez rangi</span>'}</p></div></header><dl>${facts.map(([name,value])=>`<div><dt>${name}</dt><dd>${safe(typeof value==='number'?number.format(value):value)}</dd></div>`).join('')}</dl>${places?`<h4>Miejsca na listach</h4><ul class="duels-places">${places}</ul>`:''}${best.length?`<h4>Punkty w kategoriach</h4><ul class="duels-ratings">${best.slice(0,8).map(([key,value])=>{const [id,team]=key.split('_');return `<li>${art('kategoria',id,'',[30,30])}<span>${safe((category(id)?.title||id)+' '+team)}</span><b>${number.format(value[0])}</b></li>`;}).join('')}</ul>`:''}</article>`;
 }
 async function find(nick){
  nick=String(nick||'').trim();if(!/^[A-Za-z0-9_]{2,16}$/.test(nick)){profile={error:'Nick ma od 2 do 16 liter, cyfr albo znaków _.'};drawProfile();return;}
  const mine=profile={loading:true};drawProfile();
  try{const response=await fetch('/api/duels/gracz?nick='+encodeURIComponent(nick),{credentials:'omit',headers:{Accept:'application/json'}}),value=await response.json();if(profile!==mine)return;profile=response.ok?{value}:{error:value.error||'Nie ma tego gracza na listach.'};}
  catch{if(profile===mine)profile={error:'Nie udało się pobrać profilu. Spróbuj za chwilę.'};}
  drawProfile();
 }

 // ---- reszta strony ---------------------------------------------------------------------------------------------------------
 const categories=()=>data.categories.map(c=>`<li${c.open===false?' class="is-closed"':''}>${art('kategoria',c.id,'')}<div><strong>${safe(c.title)}</strong><p>${safe(c.about)}</p>${c.open===false?'<small>Chwilowo wyłączona</small>':''}</div></li>`).join('');
 const maps=()=>data.maps.filter(m=>m.open!==false).map(m=>`<figure>${art('mapa',m.id,'Mapa '+m.title,[960,540])}<figcaption><strong>${safe(m.title)}</strong><span>${safe(m.about)}</span></figcaption></figure>`).join('');
 const classes=()=>data.classes.map(c=>`<li>${art('klasa',c.id,'')}<div><strong>${safe(c.title)}</strong><p>${safe(c.about)}</p><p class="duels-ability"><b>${safe(c.ability)}:</b> ${safe(c.effect)}</p><small>${c.level?`Poziom ${c.level} albo ${number.format(c.price)} $ Duels`:'Dla każdego od początku'}</small></div></li>`).join('');
 const tiers=()=>data.tiers.map(t=>`<li>${art('ranga',t.id,'')}<strong>${safe(t.title)}</strong><small>od ${number.format(t.from)} pkt</small></li>`).join('');
 const shop=()=>`${data.shop.ranks.map(r=>`<li>${art('sklep',r.id,'')}<div><strong>${safe(r.title)}</strong><p>Tydzień ${zl(r.week)}, cała edycja ${zl(r.edition)}</p><small>Karnet ${r.passDiscount>=100?'za darmo':'tańszy o '+r.passDiscount+'%'}</small></div></li>`).join('')}<li>${image('sklep-karnet','',[112,112])}<div><strong>Karnet premium</strong><p>${zl(data.shop.pass)} na całą edycję</p><small>30 poziomów: kosmetyki i pieniądze Duels</small></div></li>`;
 function calendar(){
  const now=Date.now(),dates=[],own=window.RawCraftModesPage?.find('duels'),start=own?.opensAt||own?.startedAt||data.opensAt,end=own?own.endsAt:data.endsAt;if(start)dates.push([start>now?'Start edycji':'Edycja trwa od',start]);if(end)dates.push([end>now?'Koniec edycji':'Edycja skończyła się',end]);
  const posts=(window.RawCraftSeoData?.published(window.RAWCRAFT_PUBLIC_CONTENT||window.RAWCRAFT_CONFIG||{})||[]).filter(post=>/duels/i.test(post.title+' '+(post.category||''))).slice(0,3);
  return `${dates.length?`<dl class="duels-dates">${dates.map(([name,at])=>`<div><dt>${name}</dt><dd><time datetime="${new Date(at).toISOString()}">${safe(day.format(at))}</time></dd></div>`).join('')}${!end&&start<=now?'<div><dt>Koniec edycji</dt><dd>Data jeszcze nieustalona</dd></div>':''}</dl>`:'<p class="duels-hint">Termin następnej edycji podamy tutaj.</p>'}<p>Gdy zaczyna się nowa edycja, ranking, pieniądze Duels i karnet ruszają od nowa. Kosmetyki, klasy, poziom i historia walk zostają. Najlepsi z poprzedniej edycji dostają nagrody.</p>${posts.length?`<ul class="duels-news">${posts.map(post=>`<li><a href="/aktualnosci?post=${encodeURIComponent(post.id)}">${safe(post.title)}</a><span>${safe(post.excerpt||'')}</span></li>`).join('')}</ul>`:''}<p><a href="/aktualnosci">Wszystkie aktualności</a></p>`;
 }
 const question=(title,text)=>`<details class="faq-item"><summary>${title}</summary><div>${text}</div></details>`;
 function body(){
  return `<div class="duels-page" data-duels>
  <section class="duels-top panel"><div class="duels-brand">${image('logo','RawCraft Duels',[860,189],false)}<p>Pojedynki, SkyWars, Spleef i wyścigi na elytrach. Sam, we dwóch albo w ośmiu naraz. Wszyscy mają ten sam zestaw.</p><div data-duels-status aria-live="polite"></div></div><div class="duels-mascot">${image('rycek-v2','Rycek, maskotka Duels',[360,360],false)}</div></section>
  <section class="duels-section panel" aria-labelledby="duels-join"><h2 id="duels-join">Jak zacząć</h2><ol class="duels-steps"><li><strong>Wejdź na serwer</strong><span>Adres znajdziesz na stronie głównej. Grasz na Minecraft Java od 1.21.6.</span></li><li><strong>Kliknij kompas w Lobby</strong><span>Wybierz Duels. Konto, portfel i RawCoins są te same co w całej sieci.</span></li><li><strong>Wybierz kategorię</strong><span>Zestaw dostajesz na czas walki. Z Survivala niczego nie przenosisz.</span></li></ol></section>
  <section class="duels-section panel" aria-labelledby="duels-rank"><h2 id="duels-rank">Rankingi</h2><div data-duels-tabs></div><div data-duels-table aria-live="polite"></div><p class="duels-hint" data-duels-updated></p></section>
  <section class="duels-section panel" aria-labelledby="duels-find"><h2 id="duels-find">Profil gracza</h2><form class="duels-find" data-duels-find><label for="duels-nick">Nick</label><input class="input" id="duels-nick" name="nick" autocomplete="off" maxlength="16" placeholder="np. Steve"><button class="button button-primary" type="submit">Pokaż profil</button></form><div data-duels-profile aria-live="polite"></div></section>
  <section class="duels-section panel" aria-labelledby="duels-kinds"><h2 id="duels-kinds">Kategorie walk</h2><p>Każda kategoria ma osobny ranking, osobno dla 1v1 i 2v2. SkyWars to jedna wspólna poczekalnia bez rankingu. Zestawy są takie same dla wszystkich.</p><ul class="duels-cards" data-duels-categories></ul></section>
  <section class="duels-section panel" aria-labelledby="duels-ffa"><h2 id="duels-ffa">Każdy na każdego</h2><p>Do ośmiu graczy na jednej wielkiej arenie. Gdy do poczekalni wejdzie drugi gracz, rusza odliczanie 30 sekund. Im więcej osób, tym szybszy start.</p><ul class="duels-cards duels-cards--three">${[['skywars','SkyWars','Przed startem wybierasz zestaw i głosujesz na rodzaj meczu. Potem 36 skrzyń, prezenty dla wszystkich i strefa, która się zwęża.'],['wyscig','Wyścig','Trasa z pierścieniami przez góry. Możesz też lecieć sam, na czas.'],['spleef','Spleef','Trzy piętra śniegu. Kto spadnie, odpada.']].map(([id,title,text])=>`<li>${art('kategoria',id,'')}<div><strong>${title}</strong><p>${text}</p><small>/duels ${id}${id==='skywars'?'':' ffa'}</small></div></li>`).join('')}</ul></section>
  <section class="duels-section panel" aria-labelledby="duels-crate"><h2 id="duels-crate">Skrzynia Areny</h2><div class="duels-crate">${image('skrzynia','Skrzynia Areny',[200,200])}<div><p>Stoi na środku spawnu. Wypadają z niej pieniądze Duels, punkty karnetu i kosmetyki, których nie ma w sklepie. Najpóźniej co 20. otwarcie daje kosmetyk.</p><p><strong>Klucza nie da się kupić.</strong> Dostajesz go za granie:</p><ul class="duels-fair"><li><strong>Wyzwania</strong><span>Klucz za komplet zadań dnia i za każde zadanie tygodnia.</span></li><li><strong>Discord</strong><span>Połącz konto i wpisz w grze <code>/discord</code>: 3 klucze na start, potem nowy co tydzień.</span></li><li><strong>Karnet</strong><span>10 kluczy na ścieżce darmowej.</span></li><li><strong>Poziomy</strong><span>Klucz co 5 poziomów.</span></li></ul><p>Szanse zobaczysz w grze: <code>/skrzynia szanse</code>.</p></div></div></section>
  <section class="duels-section panel" aria-labelledby="duels-maps"><h2 id="duels-maps">Mapy</h2><p>Od małych aren sumo po trasę na ponad 200 bloków. Każdy startuje w takich samych warunkach. Po każdej walce arena wraca do początku.</p><div class="duels-maps" data-duels-maps></div></section>
  <section class="duels-section panel" aria-labelledby="duels-training"><h2 id="duels-training">Trening PvP</h2><p>Nie czujesz się pewnie? Wpisz <code>/trening</code> i walcz z botami: 1 na 1, 2 na 2, przetrwanie albo seria trafień. Jest pięć poziomów, a jeden sam dopasowuje się do Ciebie. Trening nie zmienia rankingu ani statystyk.</p></section>
  <section class="duels-section panel" aria-labelledby="duels-classes"><h2 id="duels-classes">Klasy</h2><p>Klasy działają w kategorii „Klasy”. W rankingu walczą tylko cztery, które ma każdy.</p><ul class="duels-cards duels-cards--four" data-duels-classes></ul></section>
  <section class="duels-section panel" aria-labelledby="duels-tiers"><h2 id="duels-tiers">Rangi rankingu</h2><p>Zaczynasz od kwalifikacji. Wygrana z silniejszym daje więcej punktów.</p><ol class="duels-tiers" data-duels-tiers></ol></section>
  <section class="duels-section panel" aria-labelledby="duels-shop"><h2 id="duels-shop">ItemShop Duels</h2><p>Rangi i karnet kupujesz w grze komendą <code>/itemshop</code>, złotówkami z portfela. Działają tylko w Duels. Dają wygląd i wygodę: żadna ranga nie dodaje siły, zbroi, życia ani punktów.</p><ul class="duels-cards duels-cards--four" data-duels-shop></ul><p><a class="button button-primary" href="/sklep">Doładuj portfel</a></p></section>
  <section class="duels-section panel" aria-labelledby="duels-looks"><h2 id="duels-looks">Kosmetyki</h2><p>Wybierasz je komendą <code>/kosmetyki</code>. Zmieniają tylko wygląd.</p><ul class="duels-cards duels-cards--four">${[['Efekt zabójstwa','Widać go tam, gdzie padł przeciwnik.'],['Animacja zwycięstwa','Gra, gdy wygrasz pojedynek.'],['Tytuł i emotka','Tytuł stoi przy nicku na wynikach. Emotkę pokażesz na spawnie.'],['Wygląd zbroi i broni','Chroni i zadaje tyle samo, co zwykła.']].map(([title,text])=>`<li><div><strong>${title}</strong><p>${text}</p></div></li>`).join('')}</ul><p>Zdobędziesz je za pieniądze Duels, poziomy, osiągnięcia, karnet, rangi i w Skrzyni Areny.</p></section>
  <section class="duels-section panel" aria-labelledby="duels-fair"><h2 id="duels-fair">Uczciwa gra, bez Pay to Win</h2><ul class="duels-fair"><li><strong>Ten sam zestaw</strong><span>Obie strony dostają te same rzeczy. Niczego nie przynosisz ze sobą.</span></li><li><strong>Kupisz tylko wygląd</strong><span>Żadna ranga nie dodaje siły, zbroi, życia ani punktów rankingu.</span></li><li><strong>Równi przeciwnicy</strong><span>Ranking ELO szuka graczy na podobnym poziomie.</span></li><li><strong>Zgłoszenia</strong><span>Na <code>/zgloszenie nick powód</code> odpowiada administracja. Widzi też Waszą ostatnią walkę.</span></li></ul></section>
  <section class="duels-section panel" aria-labelledby="duels-news"><h2 id="duels-news">Edycje i nagrody</h2><div data-duels-calendar></div><p>Na koniec edycji liczy się najlepsze miejsce w kategorii i najwyższa ranga. Za każde z nich dostajesz jedną nagrodę.</p><ul class="duels-prizes"><li><strong>1. miejsce</strong><span>5 000 $ Duels, tytuł „Mistrz edycji” i efekt „Spadająca korona”</span></li><li><strong>2–3. miejsce</strong><span>3 000 $ i efekt „Spadająca korona”</span></li><li><strong>4–10. miejsce</strong><span>1 500 $</span></li><li><strong>11–50. miejsce</strong><span>600 $</span></li><li><strong>51–100. miejsce</strong><span>300 $</span></li><li><strong>Ranga</strong><span>od 200 $ za Srebro do 5 000 $ za Legendę RawCraft</span></li></ul></section>
  <section class="duels-help" aria-labelledby="duels-faq"><h2 id="duels-faq">Pytania</h2>
   ${question('Czy płacenie pomaga wygrać?','Nie. Obie strony mają zawsze ten sam zestaw. Za złotówki kupisz tylko wygląd, kolor rangi i karnet z kosmetykami.')}
   ${question('Co się stanie, gdy wyjdę w trakcie walki?','Przegrywasz ją. Po kolejnych ucieczkach czekasz coraz dłużej na następną walkę. Gdy to serwer się zrestartuje, walka się nie liczy.')}
   ${question('Jak zagrać ze znajomym?','Przeciwko niemu: <code>/duel nick</code>. Razem w 2v2: <code>/druzyna nick</code>. Prywatna walka nie daje pieniędzy ani punktów.')}
   ${question('Jak szybko znaleźć walkę?','Kliknij „Szybka walka” pod kategoriami. Trafisz tam, gdzie ktoś już czeka. Możesz też wybrać „Każdy na każdego”: wystarczy dwóch graczy.')}
   ${question('Skąd wziąć pieniądze Duels?','Za walki, wyzwania, osiągnięcia, poziomy i ze Skrzyni Areny. Wydasz je na kosmetyki i klasy. Nie da się ich przenieść z Survivala ani na Survival.')}
   ${question('Ktoś oszukuje. Co robić?','Wpisz w grze <code>/zgloszenie nick powód</code>. Administracja zobaczy też Waszą ostatnią walkę.')}
  </section></div>`;
 }

 // ---- rysowanie -------------------------------------------------------------------------------------------------------------
 const fill=(name,html)=>{const root=document.querySelector(`[data-duels] [data-duels-${name}]`);if(root&&root.dataset.drawn!==html){root.innerHTML=html;root.dataset.drawn=html;}};
 function drawBoards(){fill('tabs',tabs());fill('table',table());fill('updated',data.updatedAt?'Ostatnie dane z serwera: '+safe(day.format(data.updatedAt))+'.':'');}
 function drawProfile(){fill('profile',profileBox());}
 function draw(){if(!document.querySelector('[data-duels]'))return;fill('status',statusBox());drawBoards();drawProfile();fill('categories',categories());fill('maps',maps());fill('classes',classes());fill('tiers',tiers());fill('shop',shop());fill('calendar',calendar());}
 const valid=value=>value&&['soon','stale','live'].includes(value.status)&&['categories','maps','classes','tiers'].every(k=>Array.isArray(value[k])&&value[k].length>0)&&value.tops&&typeof value.tops==='object'&&Array.isArray(value.shop?.ranks);
 async function refresh(){
  if(request||Date.now()-loadedAt<45000)return;loadedAt=Date.now();
  try{request=fetch('/api/duels',{credentials:'omit',headers:{Accept:'application/json'}});const response=await request;if(!response.ok)throw Error();const value=await response.json();if(!valid(value))throw Error();data=value;if(!base.boards.some(b=>b.id===pick.board)&&!category(pick.board))pick.board='week';draw();}
  catch{loadedAt=Date.now()-30000;}finally{request=null;}
 }
 function mount(){
  clearInterval(timer);if(!document.querySelector('[data-duels]'))return;
  // Linki z gry i z Discorda: /duels?ranking=sword&sklad=2v2 oraz /duels?gracz=Nick
  const query=new URLSearchParams(location.search),board=query.get('ranking'),nick=query.get('gracz');if(board&&(base.boards.some(b=>b.id===board)||category(board)))pick={board,team:query.get('sklad')==='2v2'?'2v2':'1v1',all:false};
  draw();refresh();timer=setInterval(()=>{if(!document.hidden)refresh();},60000);if(nick){const field=document.querySelector('#duels-nick');if(field)field.value=nick.slice(0,16);find(nick);}
 }
 document.addEventListener('click',event=>{
  const at=name=>event.target.closest?.(`[data-duels-${name}]`),board=at('board'),team=at('team'),player=at('player');
  if(board||team){if(board)pick={board:board.dataset.duelsBoard,team:pick.team,all:false};else pick={...pick,team:team.dataset.duelsTeam,all:false};drawBoards();document.querySelector(board?`[data-duels-board="${CSS.escape(pick.board)}"]`:`[data-duels-team="${pick.team}"]`)?.focus({preventScroll:true});history.replaceState(history.state,'',location.pathname+'?'+new URLSearchParams({...(location.pathname==='/rankingi'?{tryb:'duels'}:{}),ranking:pick.board,...(category(pick.board)?{sklad:pick.team}:{})}));return;}
  if(at('all')){pick.all=!pick.all;drawBoards();return;}
  if(player){const field=document.querySelector('#duels-nick');if(field)field.value=player.dataset.duelsPlayer;find(player.dataset.duelsPlayer);document.querySelector('#duels-find')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});}
 });
 document.addEventListener('submit',event=>{const form=event.target.closest?.('[data-duels-find]');if(!form)return;event.preventDefault();find(new FormData(form).get('nick'));});
 window.addEventListener('rawcraft:route-ready',mount);window.addEventListener('rawcraft:modes',()=>{if(document.querySelector('[data-duels]')){fill('status',statusBox());fill('calendar',calendar());}});
 const boards=()=>'<div data-duels><h2>Rankingi Duels</h2><div data-duels-tabs></div><div data-duels-table aria-live="polite"></div><p class="duels-hint" data-duels-updated></p><div data-duels-profile aria-live="polite"></div></div>';
 window.RawCraftDuelsPage={body,boards,data:()=>data};
})();
