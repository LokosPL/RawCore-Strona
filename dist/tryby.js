/* Tryby: wspolny stan calej sieci, podstrony /tryby, /survival, /rankingi i /pomoc, wybor trybu w sklepie i status w stopce.
   Dane daje jedno API (/api/modes). Zasilane jest przez Lobby, wiec nowy tryb z RAWCRAFT Control pojawia sie tu bez zmian na stronie. */
(()=>{
 'use strict';
 const base=window.RawCraftModes;if(!base)return;
 const safe=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const number=new Intl.NumberFormat('pl-PL'),day=new Intl.DateTimeFormat('pl-PL',{timeZone:'Europe/Warsaw',day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'}),hour=new Intl.DateTimeFormat('pl-PL',{timeZone:'Europe/Warsaw',hour:'2-digit',minute:'2-digit'});
 const arrow='<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-5-5 5 5-5 5"/></svg>';
 const valid=value=>value&&value.version===1&&Array.isArray(value.modes)&&value.modes.every(m=>m&&typeof m.id==='string'&&typeof m.label==='string');
 let feed=valid(window.RAWCRAFT_MODES)?window.RAWCRAFT_MODES:{version:1,known:false,fresh:false,updatedAt:null,modes:[]},loadedAt=feed.updatedAt?Date.now():0,request=null,failed=false;
 /* Zanim Lobby pierwszy raz sie zglosi, pokazujemy to, co na pewno jest na serwerze, bez udawania, ze znamy stan. */
 const all=()=>feed.modes.length||feed.known?feed.modes:['survival',...(window.RAWCRAFT_DUELS?['duels']:[])].map(id=>({id,label:id==='duels'?'RawCraft Duels':'Survival',description:'',access:null,players:null,edition:0,startedAt:0,opensAt:0,endsAt:0,breakUntil:0,lists:false}));
 const find=id=>all().find(m=>m.id===id);
 const live=()=>feed.fresh&&!failed;
 const info=mode=>{const own=Object.hasOwn(base.modes,mode.id)?base.modes[mode.id]:null;return {art:own?.art||'nowy',page:own?.page||'/tryby?tryb='+encodeURIComponent(mode.id),about:own?.about||mode.description||'Nowy tryb RawCraft. Więcej napiszemy przed startem.',tags:own?.tags||[]};};
 const state=mode=>live()&&Object.hasOwn(base.states,mode.access)?base.states[mode.access]:base.unknown;
 const players=n=>n===1?'1 gracz':number.format(n)+(n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?' gracze':' graczy');
 function left(at){let s=Math.max(0,Math.floor((at-Date.now())/1000));const d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);return d?`${d} d ${h} h ${m} min`:h?`${h} h ${m} min ${s%60} s`:`${m} min ${s%60} s`;}
 /** Ile trwa edycja: pelne dni, a pierwszego dnia godziny. */
 const lasting=ms=>{const d=Math.floor(ms/86400000),h=Math.max(1,Math.floor(ms/3600000));return d>=1?d===1?'1 dzień':number.format(d)+' dni':h===1?'1 godzinę':h+(h%10>=2&&h%10<=4&&(h<12||h>14)?' godziny':' godzin');};
 const clock=at=>`<b data-mode-clock="${at}">${left(at)}</b>`;
 /** Co gracz ma wiedziec w jednym zdaniu. */
 function line(mode){
  const now=Date.now(),known=state(mode);
  if(mode.opensAt>now&&mode.access!=='PUBLICZNY')return `Start ${safe(day.format(mode.opensAt))}.`;
  if(live()&&mode.access==='PRZERWA'&&mode.breakUntil>now)return `Wracamy o ${safe(hour.format(mode.breakUntil))}. Poczekaj w Lobby.`;
  return safe(known.text);
 }
 const badge=mode=>{const s=state(mode);return `<span class="mode-badge mode-badge--${s.tone}">${safe(s.title)}</span>`;};
 /** Od kiedy trwa edycja i kiedy sie skonczy; gdy konca nie ustalono, mowimy to wprost. */
 function term(mode){
  const now=Date.now(),rows=[];
  if(mode.opensAt>now&&mode.access!=='PUBLICZNY')rows.push(['Start za',clock(mode.opensAt)]);else if(mode.startedAt)rows.push(['Trwa od',safe(new Intl.DateTimeFormat('pl-PL',{timeZone:'Europe/Warsaw',day:'numeric',month:'long'}).format(mode.startedAt))],['Trwa już',lasting(now-mode.startedAt)]);
  if(mode.endsAt>now)rows.push(['Koniec za',clock(mode.endsAt)]);else if(mode.startedAt&&mode.access==='PUBLICZNY')rows.push(['Koniec edycji','bez daty']);
  return rows;
 }
 function facts(mode){
  const rows=[['Gracze',live()&&Number.isInteger(mode.players)?number.format(mode.players):'—'],['Edycja',mode.edition?'#'+mode.edition:'—'],...term(mode)];
  return `<dl class="mode-facts">${rows.map(([name,value])=>`<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
 }
 const art=(mode,eager=false)=>`<img src="assets/tryby/${info(mode).art}-v1.webp" alt="" width="1280" height="720"${eager?' fetchpriority="high"':' loading="lazy"'} decoding="async">`;
 const card=mode=>{const own=info(mode);return `<article class="mode-card mode-card--${state(mode).tone} panel"><div class="mode-art">${art(mode)}${badge(mode)}</div><div class="mode-body"><h2>${safe(mode.label)}</h2><p>${safe(own.about)}</p>${own.tags.length?`<ul class="mode-tags">${own.tags.map(tag=>`<li>${safe(tag)}</li>`).join('')}</ul>`:''}${facts(mode)}<p class="mode-line">${line(mode)}</p><a class="button button-primary" href="${safe(own.page)}">Dowiedz się więcej ${arrow}</a></div></article>`;};
 const cards=()=>all().length?all().map(card).join(''):'<div class="mode-empty panel"><strong>Nie ma teraz otwartych trybów</strong><p>O nowym trybie napiszemy tutaj i na Discordzie.</p></div>';
 const stamp=()=>live()?'':`<p class="mode-stale" role="status">Serwer nie przysłał nowych danych${feed.updatedAt?' od '+safe(day.format(feed.updatedAt)):''}. Gdy wróci, stan pokaże się sam.</p>`;

 // ---- /tryby ----------------------------------------------------------------------------------------------------------------------------
 const asked=()=>new URLSearchParams(location.search).get('tryb')||'';
 const modesBody=()=>`<div data-modes-page>${modesInner()}</div>`;
 const listPage=()=>`${stamp()}<div class="mode-grid">${cards()}</div><p class="mode-foot">Jedno konto i jeden portfel działają we wszystkich trybach. Każdy tryb ma własne pieniądze, rankingi i edycję.</p>`;
 /** Tryb bez wlasnej podstrony: wszystko, co wiemy z sieci. */
 const onePage=mode=>`${stamp()}<section class="mode-hero panel">${art(mode,true)}<div><h2>${safe(mode.label)}</h2>${badge(mode)}<p>${safe(info(mode).about)}</p>${facts(mode)}<p class="mode-line">${line(mode)}</p><div class="mode-actions"><button type="button" class="button button-primary" data-action="join">Jak dołączyć ${arrow}</button>${mode.lists?`<a class="button button-outline" href="/rankingi?tryb=${encodeURIComponent(mode.id)}">Rankingi</a>`:''}<a class="button button-outline" href="/tryby">Wszystkie tryby</a></div></div></section>`;

 // ---- /survival -------------------------------------------------------------------------------------------------------------------------
 const statusBox=mode=>mode?`<div class="mode-status mode-status--${state(mode).tone}">${badge(mode)}<p>${line(mode)}</p></div>${facts(mode)}`:'';
 function survivalBody(){
  const data=base.survival,picture=(name,alt,lazy=true)=>`<img src="assets/tryby/${name}-v1.webp" alt="${safe(alt)}" width="960" height="540"${lazy?' loading="lazy"':''} decoding="async">`;
  return `<div class="mode-page" data-survival>
  <section class="mode-hero panel">${art({id:'survival'},true)}<div><h2>Zbuduj swoje miejsce</h2><p>${safe(base.modes.survival.about)}</p><div data-mode-status="survival" aria-live="polite">${statusBox(find('survival'))}</div><div class="mode-actions"><button type="button" class="button button-primary" data-action="join">Dołącz do gry ${arrow}</button><a class="button button-outline" href="/plan">Plan wydarzeń</a><a class="button button-outline" href="/rankingi?tryb=survival">Rankingi</a></div></div></section>
  <section class="mode-section panel" aria-labelledby="survival-start"><h2 id="survival-start">Jak zacząć</h2><ol class="mode-steps">${data.steps.map(([title,text])=>`<li><strong>${safe(title)}</strong><span>${safe(text)}</span></li>`).join('')}</ol></section>
  <div class="mode-topics">${data.sections.map(one=>`<section class="mode-topic panel${one.image?' mode-topic--wide':''}" id="${one.id}" aria-labelledby="t-${one.id}">${one.image?picture(one.image,one.alt):''}<div><h2 id="t-${one.id}">${safe(one.title)}</h2><p>${safe(one.about)}</p><ul>${one.points.map(point=>`<li>${safe(point)}</li>`).join('')}</ul><p class="mode-command"><code>${safe(one.command)}</code>${one.more?`<a href="${one.more[1]}">${safe(one.more[0])} ${arrow}</a>`:''}</p></div></section>`).join('')}</div>
  <section class="mode-section panel" aria-labelledby="survival-top"><h2 id="survival-top">Rankingi</h2><div data-mode-lists="survival" data-short><p class="mode-hint">Pobieram rankingi…</p></div><a class="mode-more" href="/rankingi?tryb=survival">Zobacz wszystkie rankingi ${arrow}</a></section>
  <section class="mode-section panel" aria-labelledby="survival-gallery"><h2 id="survival-gallery">Galeria</h2><p>Prawdziwe budowle z naszej Otchłani i Endu.</p><div class="mode-gallery">${data.gallery.map(([name,title])=>`<button type="button" data-mode-picture="${name}" data-title="${safe(title)}"><figure>${picture(name,title)}<figcaption>${safe(title)}</figcaption></figure></button>`).join('')}</div></section></div>`;
 }

 // ---- rankingi --------------------------------------------------------------------------------------------------------------------------
 const lists=new Map(),shown=new Map();
 const tabs=(name,items,active)=>`<div class="mode-tabs" role="group" aria-label="${name}">${items.map(([id,title,key])=>`<button type="button" data-${key}="${safe(id)}" aria-pressed="${id===active}">${safe(title)}</button>`).join('')}</div>`;
 function rankingModes(){return [['portfel','Cała sieć'],...all().filter(m=>m.lists||m.id==='duels').map(m=>[m.id,m.label.replace(/^RawCraft /,'')])];}
 const rankingPick=()=>{const wanted=asked()||'portfel',items=rankingModes();return items.some(([id])=>id===wanted)?wanted:'portfel';};
 function rankingsBody(){
  const pick=rankingPick();
  return `<div class="mode-page" data-rankings-page="${safe(pick)}">${tabs('Wybierz tryb',rankingModes().map(row=>[...row,'rank-mode']),pick)}${pick==='portfel'?'<div class="spending-home" data-spending-home></div>':pick==='duels'&&window.RawCraftDuelsPage?.boards?`<section class="mode-section panel">${window.RawCraftDuelsPage.boards()}</section>`:`<section class="mode-section panel" data-mode-lists="${safe(pick)}"><p class="mode-hint">Pobieram rankingi…</p></section>`}</div>`;
 }
 function drawLists(box){
  const id=box.dataset.modeLists,data=lists.get(id),short=box.hasAttribute('data-short');let html;
  if(!data)return;
  if(!data.lists.length)html=`<p class="mode-hint">${data.failed?'Nie udało się pobrać rankingów. Spróbujemy znowu za chwilę.':'Rankingi pojawią się, gdy serwer je przyśle.'}</p>`;
  else{
   const active=data.lists.find(l=>l.id===shown.get(id))||data.lists[0];
   html=`${tabs('Ranking',(short?data.lists.slice(0,4):data.lists).map(l=>[l.id,l.title,'mode-list']),active.id)}<p class="mode-hint">${safe(active.about)}</p>${active.rows.length?`<ol class="mode-rows">${active.rows.slice(0,short?5:10).map(([name,result],i)=>`<li${i<3?` class="mode-place-${i+1}"`:''}><span>${i+1}</span><b>${safe(name)}</b><em>${safe(result)}</em></li>`).join('')}</ol>`:'<p class="mode-hint">Pierwsze miejsce jest wolne.</p>'}${short?'':`<p class="mode-hint">${data.edition?'Edycja #'+data.edition+'. ':''}Administracja nie liczy się w rankingach.${data.updatedAt?' Dane z '+safe(day.format(data.updatedAt))+'.':''}</p>`}`;
  }
  if(box.dataset.drawn!==html){box.innerHTML=html;box.dataset.drawn=html;}
 }
 async function loadLists(){
  for(const box of document.querySelectorAll('[data-mode-lists]')){
   const id=box.dataset.modeLists,kept=lists.get(id);if(kept&&Date.now()-kept.at<60000){drawLists(box);continue;}
   try{const response=await fetch('/api/modes/rankingi?tryb='+encodeURIComponent(id),{credentials:'omit',headers:{Accept:'application/json'}});if(!response.ok&&response.status!==404)throw Error();const value=response.ok?await response.json():{lists:[]};lists.set(id,{...value,lists:Array.isArray(value.lists)?value.lists:[],at:Date.now()});}
   catch{if(!kept)lists.set(id,{lists:[],failed:true,at:Date.now()-45000});}
   if(box.isConnected)drawLists(box);
  }
 }

 // ---- sklep -----------------------------------------------------------------------------------------------------------------------------
 let shopMode='';
 function shopBody(){
  const modes=all();if(!modes.length)return '';if(!modes.some(m=>m.id===shopMode))shopMode=modes[0].id;
  const mode=modes.find(m=>m.id===shopMode),own=base.shop[mode.id],duels=mode.id==='duels'?window.RawCraftDuelsPage?.data()?.shop:null,zl=grosze=>number.format(grosze/100)+' zł';
  const inside=duels?`<h3>Sklep Duels</h3><p>Podejdź do sklepu na spawnie Duels. Płacisz tylko za wygląd: nikt nie kupi przewagi w walce.</p><ul>${duels.ranks.map(r=>`<li>${safe(r.title)}: tydzień ${zl(r.week)}, cała edycja ${zl(r.edition)}</li>`).join('')}<li>Karnet premium Duels: ${zl(duels.pass)} na całą edycję</li></ul>`:own?`<h3>${safe(own.title)}</h3><p>${safe(own.text)}</p><ul>${own.items.map(item=>`<li>${safe(item)}</li>`).join('')}</ul>`:`<h3>${safe(mode.label)}</h3><p>Ten sam portfel działa też tutaj. Co można kupić, zobaczysz w sklepie na miejscu.</p>`;
  return `<h2 id="shop-modes">Na co wydasz środki?</h2><p>Portfel jest wspólny. Doładowujesz go raz i płacisz w każdym trybie.</p>${tabs('Wybierz tryb',modes.map(m=>[m.id,m.label.replace(/^RawCraft /,''),'shop-mode']),shopMode)}<div class="mode-shop">${inside}<a class="mode-more" href="${safe(info(mode).page)}">Poznaj ten tryb ${arrow}</a></div>`;
 }

 // ---- /pomoc ----------------------------------------------------------------------------------------------------------------------------
 const helpBody=()=>`<div class="mode-page"><section class="mode-section panel"><h2>Co się dzieje?</h2><div class="mode-help">${base.help.map(([title,steps],i)=>`<details class="faq-item"${i?'':' open'}><summary>${safe(title)}</summary><div><ol>${steps.map(step=>`<li>${safe(step)}</li>`).join('')}</ol></div></details>`).join('')}</div></section><section class="mode-section panel"><h2>Dalej nie działa?</h2><p>Napisz na Discordzie. Podaj nick, godzinę i to, co widzisz na ekranie. W grze możesz też wpisać <code>/helpop</code> i opisać problem.</p><div class="mode-actions"><button type="button" class="button button-primary" data-action="discord">Przejdź na Discorda ${arrow}</button><a class="button button-outline" href="/faq">Pytania i odpowiedzi</a></div></section></div>`;

 // ---- rysowanie -------------------------------------------------------------------------------------------------------------------------
 const still=html=>html.replace(/(data-mode-clock="\d+">)[^<]*/g,'$1');
 function fill(el,html){if(!el)return;const same=still(html);if(el.dataset.drawn!==same){el.innerHTML=html;el.dataset.drawn=same;}}
 function foot(){
  const known=live(),modes=feed.modes,open=modes.filter(m=>m.access==='PUBLICZNY').length,count=modes.reduce((sum,m)=>sum+(m.players||0),0),bad=modes.filter(m=>m.access==='NIEDOSTEPNY').length;
  for(const el of document.querySelectorAll('[data-network-status]')){el.dataset.tone=!known?'none':bad?'off':open?'on':'wait';fill(el,`<strong>${!known?'Brak danych z serwera':bad?'Część trybów nie działa':open?'Sieć działa':'Tryby są zamknięte'}</strong><small>${known?`Otwarte tryby: ${open} · ${players(count)} w trybach`:'Sprawdzimy znowu za chwilę'}</small>`);}
  for(const el of document.querySelectorAll('[data-footer-modes]'))fill(el,all().map(m=>`<a href="${safe(info(m).page)}">${safe(m.label.replace(/^RawCraft /,''))}</a>`).join(''));
 }
 function draw(){
  foot();const page=document.querySelector('[data-modes-page]');if(page)fill(page,modesInner());
  for(const el of document.querySelectorAll('[data-mode-status]'))fill(el,statusBox(find(el.dataset.modeStatus)));
  fill(document.querySelector('[data-modes-home]'),all().length?`<div class="section-mini-heading"><h2>W co dziś grasz?</h2><a class="text-button" href="/tryby">Wszystkie tryby ${arrow}</a></div><div class="mode-grid">${all().slice(0,3).map(card).join('')}</div>`:'');
  fill(document.querySelector('[data-hero-modes]'),all().slice(0,4).map(mode=>{const s=state(mode);return `<a href="${safe(info(mode).page)}" class="hero-mode hero-mode--${s.tone}"><i aria-hidden="true"></i><strong>${safe(mode.label.replace(/^RawCraft /,''))}</strong><small>${live()&&mode.access==='PUBLICZNY'&&Number.isInteger(mode.players)?players(mode.players):safe(s.title)}</small></a>`;}).join(''));
  fill(document.querySelector('[data-shop-modes]'),shopBody());
  for(const el of document.querySelectorAll('[data-duels-nav]'))el.hidden=feed.known?!find('duels'):!window.RAWCRAFT_DUELS;
 }
 const modesInner=()=>{const one=find(asked());return one?onePage(one):listPage();};
 async function refresh(force=false){
  if(request||!force&&Date.now()-loadedAt<14000)return;loadedAt=Date.now();
  try{request=fetch('/api/modes',{credentials:'omit',headers:{Accept:'application/json'}});const response=await request;if(!response.ok)throw Error();const value=await response.json();if(!valid(value))throw Error();feed=value;failed=false;}
  catch{failed=Date.now()-(feed.updatedAt||0)>720000||!feed.updatedAt;}finally{request=null;draw();window.dispatchEvent(new CustomEvent('rawcraft:modes'));}
 }
 setInterval(()=>{if(!document.hidden)refresh();},15000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
 setInterval(()=>{if(document.hidden)return;let due=false;for(const el of document.querySelectorAll('[data-mode-clock]')){const at=Number(el.dataset.modeClock),text=left(at);if(el.textContent!==text)el.textContent=text;if(at<=Date.now()&&!el.dataset.done){el.dataset.done='1';due=true;}}if(due)setTimeout(()=>refresh(true),2500);},1000);
 setInterval(()=>{if(!document.hidden)loadLists();},60000);
 document.addEventListener('click',event=>{
  const at=name=>event.target.closest?.(`[data-${name}]`),rank=at('rank-mode'),list=at('mode-list'),store=at('shop-mode'),picture=at('mode-picture');
  if(rank){window.RawCraftNavigation?.navigate('/rankingi'+(rank.dataset.rankMode==='portfel'?'':'?tryb='+encodeURIComponent(rank.dataset.rankMode)),{replace:true});return;}
  if(list){const box=list.closest('[data-mode-lists]');shown.set(box.dataset.modeLists,list.dataset.modeList);drawLists(box);box.querySelector(`[data-mode-list="${CSS.escape(list.dataset.modeList)}"]`)?.focus({preventScroll:true});return;}
  if(store){shopMode=store.dataset.shopMode;draw();document.querySelector(`[data-shop-mode="${CSS.escape(shopMode)}"]`)?.focus({preventScroll:true});return;}
  if(picture){const dialog=document.querySelector('#modal'),content=document.querySelector('#modal-content');content.innerHTML=`<div class="dialog-content mode-view"><h2 id="modal-title">${safe(picture.dataset.title)}</h2><img src="assets/tryby/${safe(picture.dataset.modePicture)}-v1.webp" alt="${safe(picture.dataset.title)}" width="960" height="540"></div>`;if(!dialog.open)dialog.showModal();}
 });
 window.addEventListener('rawcraft:route-ready',()=>{draw();refresh();loadLists();});
 const status=id=>{const mode=find(id);if(!feed.known||!mode)return null;const s=state(mode);return {tone:s.tone==='none'?'off':s.tone,title:s.title,text:line(mode),players:live()?mode.players:null,edition:mode.edition,term:term(mode)};};
 window.RawCraftModesPage={status,modesBody,survivalBody,rankingsBody,helpBody,shopBody,find,known:()=>feed.known,get feed(){return feed;}};
 draw();
})();
