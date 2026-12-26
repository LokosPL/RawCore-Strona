/* Zakladka /voicechat: wybor wersji gry i silnika modow, plik do pobrania i instrukcja krok po kroku. */
(()=>{
 'use strict';
 const mod=window.RawCraftVoiceMod;if(!mod)return;
 const safe=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let list={games:mod.games,files:mod.files},loaded=0,pick={game:null,loader:'fabric'};
 const newest=()=>list.games.find(game=>mod.find(list.files,game,'fabric'))||list.games[0];
 const chosenLoader=()=>mod.loaders.find(l=>l.id===pick.loader)||mod.loaders[0];
 const mic=(color,crossed)=>`<svg class="voice-mic" style="--mic:${color}" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3m-4 0h8"/>${crossed?'<path d="M4 4l16 16"/>':''}</svg>`;
 const link=(url,text)=>`<a href="${safe(url)}" target="_blank" rel="noopener noreferrer">${text}</a>`;

 function result(){
  const loader=chosenLoader(),item=mod.find(list.files,pick.game,loader.id);
  if(!item)return `<div><strong>${safe(loader.name)} dla Minecrafta ${safe(pick.game)}</strong><span>Tego pliku nie mamy jeszcze w spisie. Sprawdź stronę moda.</span></div><a class="button button-primary" href="${safe(mod.page(pick.game,loader.id))}" target="_blank" rel="noopener noreferrer">Otwórz Modrinth</a>`;
  return `<div><strong>${safe(mod.name(item))}</strong><span>${safe(loader.name)} · Minecraft ${safe(pick.game)} · ${safe(mod.megabytes(item.size))}</span></div><a class="button button-primary" href="${safe(item.url)}" rel="noopener">Pobierz moda</a>`;
 }
 function steps(){
  const loader=chosenLoader(),game=safe(pick.game);
  return `<li><strong>Zainstaluj ${safe(loader.name)}</strong>To darmowy dodatek do gry, który wczytuje mody. Zamknij Minecrafta i pobierz ${link(loader.site,safe(loader.installer))}. ${loader.id==='fabric'?`Uruchom go, wybierz wersję ${game} i kliknij „Zainstaluj” („Install”).`:`Weź plik dla wersji ${game}, uruchom go, zaznacz „Install client” i kliknij OK. To plik .jar, więc na komputerze musi być Java.`}</li>
   <li><strong>Pobierz moda</strong>Kliknij żółty przycisk „Pobierz moda” powyżej. Pliku .jar nie otwieraj.</li>
   <li><strong>Otwórz folder mods</strong>Windows: naciśnij klawisze Windows + R, wklej ten adres i kliknij OK.<br><span class="voice-path"><code>%appdata%\\.minecraft\\mods</code><button type="button" data-voice-copy="%appdata%\\.minecraft\\mods">Kopiuj</button></span><br>Windows pisze, że nie ma takiego folderu? Otwórz <code>%appdata%\\.minecraft</code> i utwórz w nim folder o nazwie <code>mods</code>. Na Macu to <code>~/Library/Application Support/minecraft/mods</code>, a na Linuksie <code>~/.minecraft/mods</code>.</li>
   <li><strong>Wrzuć tam pobrany plik</strong>Przeciągnij plik .jar do folderu mods. Zostaw tylko jedną wersję tego moda.</li>
   <li><strong>Uruchom grę z ${safe(loader.name)}</strong>W launcherze, obok przycisku „Graj”, wybierz profil z nazwą ${safe(loader.name)} i wersją ${game}.</li>
   <li><strong>Wejdź na Survival i naciśnij V</strong>Wybierz mikrofon i głośność. Gdy Twój mikrofon przy nicku jest zielony, gracze obok Cię słyszą.</li>`;
 }
 function table(){
  return `<table class="voice-table"><thead><tr><th scope="col">Minecraft</th>${mod.loaders.map(l=>`<th scope="col">${safe(l.name)}</th>`).join('')}</tr></thead><tbody>${list.games.map(game=>`<tr><th scope="row">${safe(game)}</th>${mod.loaders.map(l=>{const item=mod.find(list.files,game,l.id);return `<td>${item?`<a href="${safe(item.url)}" rel="noopener" aria-label="Pobierz moda: ${safe(l.name)}, Minecraft ${safe(game)}">Pobierz</a><small>${safe(item.version)}</small>`:link(mod.page(game,l.id),'Modrinth')}</td>`;}).join('')}</tr>`).join('')}</tbody></table>`;
 }
 const question=(title,text)=>`<details class="faq-item"><summary>${title}</summary><div>${text}</div></details>`;
 function body(){
  return `<div class="voice-page" data-voicechat>
  <section class="voice-section panel" aria-labelledby="voice-get"><h2 id="voice-get"><b>1</b>Pobierz moda dla swojej wersji</h2><p>Wybierz wersję, na której wchodzisz na serwer. Zobaczysz ją w launcherze i w lewym dolnym rogu menu gry.</p>
   <div class="voice-pick"><fieldset><legend>Wersja Minecrafta</legend><div class="voice-games" data-voice-games></div></fieldset><fieldset><legend>Dodatek, który wczytuje mody</legend><div class="voice-loaders" data-voice-loaders></div></fieldset></div>
   <div class="voice-result" data-voice-result aria-live="polite"></div></section>
  <section class="voice-section panel" aria-labelledby="voice-how"><h2 id="voice-how"><b>2</b>Zainstaluj go krok po kroku</h2><p>Zajmie to około 5 minut. Grasz przez Modrinth App, Prism albo CurseForge? Wyszukaj tam „Simple Voice Chat”, kliknij instalację i przejdź do ostatniego kroku.</p><ol class="voice-steps" data-voice-steps></ol></section>
  <section class="voice-section panel" aria-labelledby="voice-talk"><h2 id="voice-talk"><b>3</b>Rozmawiaj: blisko i daleko</h2><p>Wpisz w grze <code>/glos</code>. Zobaczysz, kto Cię teraz usłyszy.</p><div class="voice-ways">
   <div><strong>Blisko</strong><p>Po prostu mów. Krótkofalówki nie potrzebujesz. Słyszą Cię gracze obok, zwykle do 24 bloków. W <code>/glos</code> zmienisz to na 8 albo 48.</p></div>
   <div><strong>Daleko</strong><p>Weź krótkofalówkę do ręki i mów. Słyszą Cię ekipa działki i znajomi, nawet w innym świecie. Oni też muszą mieć moda i krótkofalówkę w ekwipunku.</p></div></div>
   <p>Krótkofalówka jest darmowa: <code>/krotkofalowka</code>. Tam dodasz znajomych i wybierzesz kanał, czyli z kim rozmawiasz daleko: z ekipą działki, ze znajomymi albo ze wszystkimi razem.</p></section>
  <section class="voice-section panel" aria-labelledby="voice-signs"><h2 id="voice-signs">Co znaczy mikrofon przy nicku</h2><ul class="voice-signs">
   <li>${mic('#89e5b0')}<span><strong>Zielony</strong>Ma moda i może rozmawiać.</span></li><li>${mic('#ffe47a')}<span><strong>Żółty</strong>Ma moda, ale głos się jeszcze nie połączył.</span></li>
   <li>${mic('#ff727f')}<span><strong>Czerwony</strong>Wyłączył głos albo jest wyciszony.</span></li><li>${mic('#a8b7c9',true)}<span><strong>Szary, przekreślony</strong>Nie ma moda.</span></li></ul>
   <p>Masz moda? Gdy ktoś mówi, przy jego mikrofonie zobaczysz zielone fale. Przekreślony głośnik znaczy, że ta osoba wyłączyła głos w modzie i nikogo nie słyszy.</p></section>
  <section class="voice-section panel" aria-labelledby="voice-all"><h2 id="voice-all">Wszystkie wersje</h2><p>Od 1.21.6 do ${safe(list.games[0])}. Obok linku jest numer wersji moda.</p><div class="voice-table-wrap" data-voice-table></div></section>
  <section class="voice-help" aria-labelledby="voice-help"><h2 id="voice-help">Gdy coś nie działa</h2>
   ${question('Co mi to daje na serwerze?','Z graczami obok rozmawiasz normalnie, bez niczego. Z ekipą działki i ze znajomymi, którzy są daleko, rozmawiasz przez krótkofalówkę. Za pierwszą minutę z modem dostajesz raz na edycję klucze i krótkofalówkę.')}
   ${question('Mikrofon jest szary, choć mam moda','Uruchamiasz grę bez dodatku. Sprawdź w launcherze, czy wybrany profil ma w nazwie Fabric, NeoForge albo Forge, i czy plik .jar leży w folderze mods.')}
   ${question('Mikrofon jest cały czas żółty','Wyjdź z serwera i wejdź jeszcze raz. Jeśli to nie pomoże, zapora albo antywirus blokuje połączenie głosowe (UDP). Zezwól Minecraftowi i Javie na dostęp do sieci. Gdy inni mają to samo, napisz do administracji.')}
   ${question('Gra się nie uruchamia po dodaniu moda','Wersja pliku nie pasuje do gry. Usuń go z folderu mods, a tutaj wybierz dokładnie tę wersję Minecrafta, którą uruchamiasz.')}
   ${question('Nikt mnie nie słyszy','Naciśnij V i wybierz właściwy mikrofon. Przekreślony mikrofon w lewym dolnym rogu ekranu znaczy, że masz włączone wyciszenie: wyłącz je pierwszym przyciskiem w oknie V. Głos działa na Survivalu i na trybach. W Lobby go nie ma.')}
   ${question('Czy to działa na telefonie albo w wersji Bedrock?','Nie. Mod działa tylko w Minecraft Java na komputerze. Bez moda grasz normalnie, tylko bez rozmów.')}
  </section>
  <p class="voice-credit">Mod nazywa się Simple Voice Chat, a jego autorem jest henkelmax. Pliki pobierasz z ${link(mod.author,'oficjalnej strony moda na Modrinth')}. Na naszym serwerze nic nie kosztuje.</p></div>`;
 }
 function draw(){
  const root=document.querySelector('[data-voicechat]');if(!root)return;
  if(!list.games.includes(pick.game))pick.game=newest();
  root.querySelector('[data-voice-games]').innerHTML=list.games.map(game=>`<button type="button" class="voice-game" data-voice-game="${safe(game)}" aria-pressed="${game===pick.game}">${safe(game)}</button>`).join('');
  root.querySelector('[data-voice-loaders]').innerHTML=mod.loaders.map(l=>`<button type="button" class="voice-loader" data-voice-loader="${l.id}" aria-pressed="${l.id===pick.loader}"><strong>${safe(l.name)}</strong><small>${safe(l.note)}</small></button>`).join('');
  root.querySelector('[data-voice-result]').innerHTML=result();root.querySelector('[data-voice-steps]').innerHTML=steps();root.querySelector('[data-voice-table]').innerHTML=table();
 }
 const valid=value=>value&&Array.isArray(value.games)&&value.games.length>0&&value.games.length<60&&value.games.every(g=>typeof g==='string'&&mod.supported(g))&&Array.isArray(value.files)&&value.files.length>0&&value.files.every(f=>f&&mod.loaders.some(l=>l.id===f.loader)&&Array.isArray(f.games)&&f.games.every(g=>typeof g==='string')&&typeof f.url==='string'&&f.url.startsWith('https://cdn.modrinth.com/data/9eGKb6K1/')&&Number.isSafeInteger(f.size)&&typeof f.version==='string');
 async function refresh(){
  if(Date.now()-loaded<600000)return;loaded=Date.now();
  try{const response=await fetch('/api/voicechat',{credentials:'omit',headers:{Accept:'application/json'}});if(!response.ok)throw Error();const value=await response.json();if(!valid(value))throw Error();
   const before=JSON.stringify(list);list={games:value.games,files:value.files};if(JSON.stringify(list)!==before)draw();
  }catch{loaded=0;}
 }
 function mount(){
  const root=document.querySelector('[data-voicechat]');if(!root)return;
  // Link z gry: /voicechat?wersja=26.3&silnik=fabric
  const query=new URLSearchParams(location.search),game=mod.game(query.get('wersja')),loader=query.get('silnik');
  pick={game:game&&list.games.includes(game)?game:pick.game||newest(),loader:mod.loaders.some(l=>l.id===loader)?loader:pick.loader};
  draw();refresh();
 }
 document.addEventListener('click',async event=>{
  const game=event.target.closest?.('[data-voice-game]'),loader=event.target.closest?.('[data-voice-loader]'),copy=event.target.closest?.('[data-voice-copy]');
  if(game||loader){
   if(game)pick.game=game.dataset.voiceGame;else pick.loader=loader.dataset.voiceLoader;draw();
   document.querySelector(game?`[data-voice-game="${CSS.escape(pick.game)}"]`:`[data-voice-loader="${pick.loader}"]`)?.focus({preventScroll:true});
   history.replaceState(history.state,'','/voicechat?'+new URLSearchParams({wersja:pick.game,silnik:pick.loader}));return;
  }
  if(copy){const label=copy.textContent;try{await navigator.clipboard.writeText(copy.dataset.voiceCopy);copy.textContent='Skopiowano';}catch{copy.textContent='Zaznacz i skopiuj';}setTimeout(()=>{copy.textContent=label;},2200);}
 });
 window.addEventListener('rawcraft:route-ready',mount);
 window.RawCraftVoicePage={body};
})();
