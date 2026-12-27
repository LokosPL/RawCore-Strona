/* Publiczny plan z serwera: zegar nie rozpoczyna wydarzeń za Core. */
(() => {
 'use strict';
 const main=document.querySelector('#main'),reduced=matchMedia('(prefers-reduced-motion: reduce)');if(!main)return;
 const safe=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const paths={key:'<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9m-4 4l3 3m-6 0l2 2"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 11h18M7 15h3m4 0h3m-10 3h3"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',pause:'<path d="M8 5v14m8-14v14"/>',play:'<path d="m8 5 11 7-11 7z"/>',arrow:'<path d="M5 12h14m-5-5 5 5-5 5"/>',copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>',meteor:'<path d="m14 4-6 6m12-4-4 4m-3-8L5 10"/><circle cx="14" cy="15" r="6"/><path d="m12 13 3 3m-4 1h1"/>',fish:'<path d="M5 7c6-5 12-3 15 5-3 8-9 10-15 5L2 20V4zm1 0v10"/><circle cx="14" cy="10" r=".5"/>',wheat:'<path d="M12 3v19M6 4c0 5 6 5 6 5m6-5c0 5-6 5-6 5M5 10c0 5 7 5 7 5m7-5c0 5-7 5-7 5M6 16c0 4 6 4 6 4m6-4c0 4-6 4-6 4"/>',hunt:'<circle cx="12" cy="12" r="7"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/><circle cx="12" cy="12" r="1"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',snow:'<path d="M12 2v20M3 7l18 10M3 17 21 7M8 4l4 3 4-3M8 20l4-3 4 3M3 12l4 2-1 5M18 5l-1 5 4 2"/>',swords:'<path d="m4 3 11 11m-4-1 4 4 3-3m-3 3 5 5M20 3 9 14m4-1-4 4-3-3m3 3-5 5"/>',pumpkin:'<path d="M12 6c-9-5-13 13 0 15 13-2 9-20 0-15zm0 0V2l4 1M8 11l-2 3h4zm8 0 2 3h-4zM8 17l4 2 4-2"/>',egg:'<path d="M20 15a8 8 0 0 1-16 0C4 9 9 2 12 2s8 7 8 13zM5 11l4 3 3-3 3 3 4-3"/>'};
 paths.portal='<ellipse cx="12" cy="12" rx="6" ry="9"/><path d="M12 6c-2 2-2 10 0 12m0-12c2 2 2 10 0 12"/>';paths.coin='<circle cx="12" cy="12" r="8"/><path d="M14.5 9.5c-.6-.9-1.5-1.3-2.6-1.3-1.5 0-2.6.8-2.6 2s1.1 1.6 2.6 1.9 2.7.8 2.7 2-1.2 2-2.7 2c-1.2 0-2.2-.5-2.8-1.4M12 6.5v11"/>';paths.trophy='<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4m8-4h3a3 3 0 0 1-3 4M12 13v4m-4 3h8"/>';
 paths.moon='<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>';paths.rotate='<path d="M20 11a8 8 0 0 0-14-5L4 8m0-5v5h5m11 8v5h-5m5-5-2 2a8 8 0 0 1-14-5"/>';paths.bolt='<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>';
 paths.swap='<path d="M7 4 3 8l4 4M3 8h13M17 12l4 4-4 4m4-4H8"/>';
 paths.bell='<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M9 21h6"/>';
 paths.check='<path pathLength="1" d="m5 12 4 4L19 6"/>';
 const svg=name=>`<svg class="events-icon" viewBox="0 0 24 24" aria-hidden="true">${paths[name]||paths.calendar}</svg>`;
 const eventIcon=type=>({meteory:'meteor',meteor:'meteor',wedkowanie:'fish',fishing:'fish',zniwa:'wheat',harvest:'wheat',lowy:'hunt',hunt:'hunt',lato:'sun',summer:'sun',zima:'snow',winter:'snow',zabojstwa:'swords',kills:'swords',pvp:'swords',halloween:'pumpkin',wielkanoc:'egg',easter:'egg',strefa:'swords',otchlan:'portal',skup:'coin',podsumowanie:'trophy',noc:'moon',rotacja:'rotate',boost:'bolt',bank:'coin',wymiana:'swap','deszcz-kluczy':'key'}[type]||'calendar');
 let current=null,data=null,fetchedAt=0,offset=0;
 const expanded=new Set(),expansions=new WeakMap();
 const now=()=>Date.now()+offset;
 const feedStatus=()=>data?.status==='live'&&Date.now()-fetchedAt<65000?'live':data?.observedAt?'stale':'unavailable';
 const entries=()=>Array.isArray(data?.items)?data.items.filter(i=>i&&typeof i.id==='string'&&typeof i.title==='string'&&Number.isSafeInteger(i.startsAt)&&Number.isSafeInteger(i.endsAt)&&i.endsAt>now()&&['active','upcoming','paused'].includes(i.status)).slice(0,120):[];
 function date(time,full=false){try{return new Intl.DateTimeFormat('pl-PL',{timeZone:data?.timeZone||'Europe/Warsaw',...(full?{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}:{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}).format(time);}catch{return '—';}}
 function stateLabel(item){return feedStatus()!=='live'?'Plan z serwera':item.status==='active'?'Trwa':item.status==='paused'?'Wstrzymane':'Wkrótce';}
 function timeLabel(item){
  if(feedStatus()!=='live'||item.status==='paused')return date(item.startsAt);
  const remaining=(item.status==='active'?item.endsAt:item.startsAt)-now();
  if(remaining<=0)return item.status==='active'?'Zakończono':'Czekamy na start';
  const minutes=Math.ceil(remaining/60000),hours=Math.floor(minutes/60),days=Math.floor(hours/24);
  const value=days?`${days} d ${hours%24} h`:hours?`${hours} h ${minutes%60} min`:`${minutes} min`;
  return item.status==='active'?`Koniec za ${value}`:remaining<6*3600000?`Start za ${value}`:date(item.startsAt);
 }
 function chip(item,duplicate=false){return `<button type="button" class="event-chip" data-event-detail="${safe(item.id)}" ${duplicate?'tabindex="-1"':''}>${svg(eventIcon(item.type))}<strong>${safe(item.title)}</strong><span class="event-state ${feedStatus()==='live'&&item.status==='active'?'is-active':item.status==='paused'?'is-paused':''}">${stateLabel(item)}</span><time datetime="${new Date(item.startsAt).toISOString()}" data-event-time="${safe(item.id)}">${timeLabel(item)}</time></button>`;}
 function measure(state){
  if(current!==state||!state.host.isConnected)return;
  const viewport=state.host.querySelector('.events-viewport'),track=state.host.querySelector('.events-track'),group=track.firstElementChild;
  const distance=(group?.getBoundingClientRect().width||0)+(parseFloat(getComputedStyle(track).columnGap)||0),move=group?.querySelector('.event-chip')&&group.offsetWidth>viewport.clientWidth+10;
  track.style.setProperty('--events-distance',distance+'px');track.style.setProperty('--events-duration',Math.max(25,distance/22)+'s');track.classList.toggle('is-moving',!!move);
  state.host.querySelector('.events-pause').hidden=!move||reduced.matches;
  state.host.querySelector('.events-clone')?.toggleAttribute('hidden',!move);
 }
 function render(state){
  if(current!==state)return;
  const rows=entries(),status=feedStatus(),key=JSON.stringify([status,data?.automaticEnabled,rows.map(i=>[i.id,i.title,i.description,i.status,i.startsAt,i.endsAt,i.rewards,i.requirements])]);
  if(state.key===key){updateTimes();return;}state.key=key;
  if(document.querySelector('#modal[open] .event-plan'))plan(undefined,true);
  renderCard(state,rows,status);renderAgenda(state,rows,status);
  const track=state.host.querySelector('.events-track');
  if(rows.length){track.innerHTML=`<span class="events-group">${rows.map(i=>chip(i)).join('')}</span><span class="events-group events-clone" aria-hidden="true">${rows.map(i=>chip(i,true)).join('')}</span>`;}
  else track.innerHTML=`<span class="events-group"><span class="events-placeholder">${status!=='live'?'Plan wydarzeń z serwera · /wydarzenia':data?.automaticEnabled===false?'Automatyczne wydarzenia wstrzymane':'Brak nadchodzących wydarzeń'}</span></span>`;
  state.resize?.disconnect();state.resize?.observe(state.host.querySelector('.events-viewport'));state.resize?.observe(track.firstElementChild);measure(state);
 }
 function dayKey(time){try{return new Intl.DateTimeFormat('en-CA',{timeZone:data?.timeZone||'Europe/Warsaw',year:'numeric',month:'2-digit',day:'2-digit'}).format(time);}catch{return '';}}
 function hour(time){try{return new Intl.DateTimeFormat('pl-PL',{timeZone:data?.timeZone||'Europe/Warsaw',hour:'2-digit',minute:'2-digit'}).format(time);}catch{return '—';}}
 function dayLabel(time){
  const key=dayKey(time),today=dayKey(now()),tomorrow=dayKey(now()+86400000);
  let name='';try{name=new Intl.DateTimeFormat('pl-PL',{timeZone:data?.timeZone||'Europe/Warsaw',weekday:'long',day:'numeric',month:'long'}).format(time);}catch{}
  if(key!==today&&key!==tomorrow)name=name.charAt(0).toUpperCase()+name.slice(1);
  return (key===today?'Dziś · ':key===tomorrow?'Jutro · ':'')+name;
 }
 /** Plan wydarzeń na dole strony głównej: najbliższe 7 dni prosto z Survivala, pogrupowane po dniach. */
 function renderAgenda(state,rows,status){
  const host=state.agenda;if(!host?.isConnected)return;
  const source=status==='live'?'Na żywo z serwera Survival':status==='stale'?'Ostatni znany plan · czekamy na serwer':'Czekamy na terminarz z serwera';
  const days=new Map();for(const item of rows){const start=item.status==='active'?now():item.startsAt;const key=dayKey(start);if(!days.has(key))days.set(key,{time:start,items:[]});days.get(key).items.push(item);}
  const body=rows.length?[...days.values()].map(day=>`<div class="events-agenda-day"><h3>${safe(dayLabel(day.time))}</h3><ul>${day.items.map(item=>`<li><button type="button" class="events-agenda-item ${status==='live'&&item.status==='active'?'is-active':item.status==='paused'?'is-paused':''}" data-event-detail="${safe(item.id)}"><time datetime="${new Date(item.startsAt).toISOString()}">${hour(item.startsAt)}–${hour(item.endsAt)}</time>${svg(eventIcon(item.type))}<span class="events-agenda-title"><strong>${safe(item.title)}</strong><small>${safe(item.description||'')}</small></span><span class="event-state ${status==='live'&&item.status==='active'?'is-active':item.status==='paused'?'is-paused':''}">${stateLabel(item)}</span><span class="events-agenda-time" data-event-time="${safe(item.id)}">${timeLabel(item)}</span></button></li>`).join('')}</ul></div>`).join(''):`<p class="events-agenda-empty">${status==='live'?(data?.automaticEnabled===false?'Automatyczne wydarzenia są wstrzymane — administracja ogłosi kolejne terminy.':'Na razie nie ma zaplanowanych wydarzeń. Zajrzyj później!'):'Plan pojawi się, gdy serwer Survival prześle terminarz.'}</p>`;
  host.innerHTML=`<div class="section-mini-heading"><h2 id="events-agenda-title">${svg('calendar')}Plan wydarzeń</h2><span class="events-agenda-source ${status==='live'?'is-live':''}">${source}</span></div><div class="events-agenda-days">${body}</div><div class="events-agenda-foot"><span>W grze wpisz <code>/wydarzenia</code> — tam zapiszesz się na przypomnienie.</span><button type="button" class="mini-link" data-events-plan>Szczegóły i przypomnienia ${svg('arrow')}</button></div>`;
 }
 function renderCard(state,rows,status){
  const preview=state.card?.querySelector('[data-events-preview]');if(!preview)return;
  const item=rows.find(i=>i.status==='active')||rows.find(i=>i.status==='upcoming')||rows[0];
  state.card.classList.toggle('has-active-event',status==='live'&&item?.status==='active');
  const label=status!=='live'?'Terminarz serwera':item?.status==='active'?'Teraz na serwerze':item?.status==='upcoming'?'Najbliższe wydarzenie':'Plan wydarzeń';
  preview.innerHTML=item?`<span class="events-tile-kicker">${label}</span><h3>${safe(item.title)}</h3><div class="events-tile-meta"><span class="event-state ${status==='live'&&item.status==='active'?'is-active':''}">${stateLabel(item)}</span><span class="events-tile-countdown">${svg('clock')}<span data-event-time="${safe(item.id)}">${timeLabel(item)}</span></span></div>`:`<span class="events-tile-kicker">Wspólna przygoda</span><h3>Sprawdź, co przed nami</h3><p>Wydarzenia sezonowe, wyzwania i terminy — wszystko w jednym miejscu.</p>`;
 }
 function updateTimes(){
  updateProgress();
  const rows=new Map(entries().map(i=>[i.id,i]));
  document.querySelectorAll('[data-event-time]').forEach(el=>{const item=rows.get(el.dataset.eventTime);if(!item)return;const label=timeLabel(item);if(el.textContent!==label){el.textContent=label;if(!reduced.matches&&el.animate&&el.getClientRects().length){el.getAnimations().forEach(a=>a.cancel());el.animate([{opacity:.5,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'}],{duration:280,easing:'ease-out'});}}});
 }
 const duration=item=>{const minutes=Math.round((item.endsAt-item.startsAt)/60000),hours=Math.floor(minutes/60);return hours?hours+' h'+(minutes%60?' '+minutes%60+' min':''):minutes+' min';};
 function updateProgress(){
  for(const el of document.querySelectorAll('[data-event-progress]')){
   const item=entries().find(i=>i.id===el.dataset.eventProgress);if(!item)continue;
   const progress=feedStatus()==='live'&&item.status==='active'?Math.max(0,Math.min(1,(now()-item.startsAt)/(item.endsAt-item.startsAt))):0;
   el.style.setProperty('--event-progress',String(progress));el.setAttribute('aria-valuenow',String(Math.round(progress*100)));
  }
 }
 function eventMarkup(item,index,status){
  const opened=expanded.has(item.id),region='event-details-'+index;
  const list=(name,label)=>Array.isArray(item[name])&&item[name].length?'<div class="event-extra"><h4>'+label+'</h4><ul>'+item[name].map(text=>'<li>'+safe(text)+'</li>').join('')+'</ul></div>':'';
  return `<li class="event-plan-card ${status==='live'&&item.status==='active'?'is-active-event':''}" style="--event-delay:${Math.min(index,7)*55}ms"><button type="button" class="event-summary" data-event-expand="${safe(item.id)}" aria-expanded="${opened}" aria-controls="${region}"><span class="event-summary-symbol">${svg(eventIcon(item.type))}</span><span class="event-summary-copy"><strong>${safe(item.title)}</strong><span>${date(item.startsAt,true)} · ${duration(item)}</span></span><span class="event-state ${status==='live'&&item.status==='active'?'is-active':''}">${stateLabel(item)}</span><span class="event-expand-chevron" aria-hidden="true">⌄</span></button><div class="event-expand-region" id="${region}" ${opened?'':'hidden'}><div class="event-expand-content">${item.description?'<p class="event-description">'+safe(item.description)+'</p>':''}<div class="event-countdown">${svg('clock')}<strong data-event-time="${safe(item.id)}">${timeLabel(item)}</strong></div><dl class="event-facts"><div><dt>Rozpoczęcie</dt><dd><time datetime="${new Date(item.startsAt).toISOString()}">${date(item.startsAt,true)}</time></dd></div><div><dt>Zakończenie</dt><dd><time datetime="${new Date(item.endsAt).toISOString()}">${date(item.endsAt,true)}</time></dd></div><div><dt>Czas trwania</dt><dd>${duration(item)}</dd></div><div><dt>Rodzaj</dt><dd>${item.seasonal?'Wydarzenie sezonowe':item.source==='calendar'?'Według terminarza':item.source==='manual'?'Uruchamiane ręcznie':'Wydarzenie serwerowe'}</dd></div></dl>${status==='live'&&item.status==='active'?`<div class="event-progress" data-event-progress="${safe(item.id)}" role="progressbar" aria-label="Postęp wydarzenia" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>`:''}${list('requirements','Wymagania')}${list('rewards','Nagrody')}<div class="event-detail-actions"><span>Dokładne zasady${!item.rewards?.length?' i nagrody':''} sprawdzisz w grze: <code>/wydarzenia</code>.</span>${reminderMarkup(item)}</div></div></div></li>`;
 }
 function plan(selected,preserve=false){
  if(typeof openModal!=='function')return;
  const previousCopy=preserve?document.querySelector('[data-events-copy]'):null,oldList=document.querySelector('.event-plan-list'),scroll=preserve?oldList?.scrollTop||0:0;
  const focused=preserve?document.activeElement:null,focusEvent=focused?.dataset.eventExpand,focusReminder=focused?.dataset.eventReminder,refocus=focused?.hasAttribute('data-events-copy');
  const rows=entries(),status=feedStatus();
  if(!preserve){expanded.clear();const first=rows.find(i=>i.id===selected)||rows.find(i=>i.status==='active')||rows[0];if(first)expanded.add(first.id);}
  for(const id of expanded)if(!rows.some(i=>i.id===id))expanded.delete(id);
  openModal(`<section class="event-plan ${preserve?'':'is-opening'}"><div class="event-plan-heading">${svg('calendar')}<h2 id="modal-title">Wydarzenia RawCraft</h2></div><p>Wybierz wydarzenie, poznaj szczegóły i włącz powiadomienie o rozpoczęciu.</p><div class="events-freshness">${svg('clock')}${status==='live'?'Aktualny plan z serwera':status==='stale'?'Ostatni znany plan · czekamy na połączenie':'Czekamy na terminarz z serwera'}</div>${rows.length?`<ol class="event-plan-list">${rows.map((item,index)=>eventMarkup(item,index,status)).join('')}</ol>`:'<div class="event-plan-empty">'+(status==='live'?'Na razie nie ma nadchodzących wydarzeń.':'Terminarz pojawi się po odebraniu aktualnych danych z serwera.')+'</div>'}<div class="event-plan-command"><div><code>/wydarzenia</code><br><span>Otwórz wydarzenia w grze.</span></div><button type="button" class="event-copy-button" data-events-copy aria-label="Skopiuj komendę wydarzeń">${svg('copy')}<span>Kopiuj</span></button></div></section>`);
  updateProgress();loadReminders();
  if(preserve){if(previousCopy)document.querySelector('[data-events-copy]')?.replaceWith(previousCopy);const list=document.querySelector('.event-plan-list');if(list)list.scrollTop=scroll;const attr=focusEvent?'eventExpand':focusReminder?'eventReminder':null,value=focusEvent||focusReminder;if(attr)[...document.querySelectorAll('[data-event-expand],[data-event-reminder]')].find(b=>b.dataset[attr]===value)?.focus({preventScroll:true});if(refocus)document.querySelector('[data-events-copy]')?.focus({preventScroll:true});}
  else if(selected)[...document.querySelectorAll('[data-event-expand]')].find(b=>b.dataset.eventExpand===selected)?.closest('li')?.scrollIntoView({block:'nearest',behavior:reduced.matches?'instant':'smooth'});
 }
 function expandEvent(button){
  const region=document.getElementById(button.getAttribute('aria-controls'));if(!region)return;
  const old=expansions.get(region),from=region.hidden?0:region.getBoundingClientRect().height;old?.cancel();
  const opening=button.getAttribute('aria-expanded')!=='true';button.setAttribute('aria-expanded',String(opening));opening?expanded.add(button.dataset.eventExpand):expanded.delete(button.dataset.eventExpand);
  region.hidden=false;
  const height=region.firstElementChild.getBoundingClientRect().height,finish=()=>{region.hidden=!opening;region.style.removeProperty('height');region.style.removeProperty('overflow');expansions.delete(region);};
  if(reduced.matches||!region.animate){finish();return;}
  region.style.overflow='hidden';region.style.height=from+'px';
  const animation=region.animate([{height:from+'px',opacity:opening?.5:1},{height:(opening?height:0)+'px',opacity:opening?1:0}],{duration:opening?330:240,easing:'cubic-bezier(.22,.61,.36,1)',fill:'forwards'});expansions.set(region,animation);
  animation.finished.then(()=>{if(expansions.get(region)===animation){finish();animation.cancel();}}).catch(()=>{});
 }
 const accountSession=()=>window.RawCraftAccount?.socialSession();
 let reminderOwner=null,remindersReady=false,reminderIds=new Set(),reminderTask=null,reminderAt=0,reminderRevision=0,reminderSaving=false;
 function reminderMarkup(item){const ready=!accountSession()||reminderOwner===accountSession()?.csrf&&remindersReady,on=reminderIds.has(item.id)&&reminderOwner===accountSession()?.csrf;return `<button type="button" class="event-reminder" data-event-reminder="${safe(item.id)}" aria-pressed="${on}" ${ready?'':'disabled aria-busy="true"'}>${svg(on?'check':'bell')}<span>${ready?(on?'Wyłącz powiadomienie':'Włącz powiadomienie'):'Sprawdzanie…'}</span></button>`;}
 function paintReminders(){for(const button of document.querySelectorAll('[data-event-reminder]')){if(button.dataset.saving==='true')continue;const item=entries().find(i=>i.id===button.dataset.eventReminder);if(item){const replacement=document.createElement('template');replacement.innerHTML=reminderMarkup(item);const next=replacement.content.firstElementChild;button.innerHTML=next.innerHTML;button.disabled=next.disabled;button.setAttribute('aria-pressed',next.getAttribute('aria-pressed'));button.toggleAttribute('aria-busy',next.hasAttribute('aria-busy'));}}}
 async function reminderApi(data){const token=accountSession()?.csrf;if(!token)throw Error('Zaloguj się, aby włączyć powiadomienie.');const r=await fetch('/api/me/event-reminders',{method:data===undefined?'GET':'POST',credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(10000),headers:{Accept:'application/json',...(data===undefined?{}:{'Content-Type':'application/json','X-CSRF-Token':token})},body:data===undefined?undefined:JSON.stringify(data)});const result=await r.json();if(!r.ok)throw Error(result.error||'Nie udało się zapisać powiadomienia.');return result;}
 async function loadReminders(force=false){const token=accountSession()?.csrf||null;if(token!==reminderOwner){reminderOwner=token;remindersReady=false;reminderIds.clear();reminderTask=null;reminderAt=0;}if(!token){paintReminders();return;}if(reminderTask)return reminderTask;if(!force&&remindersReady&&Date.now()-reminderAt<10000){paintReminders();return;}
  const revision=reminderRevision;const task=(async()=>{try{const value=await reminderApi();if(accountSession()?.csrf!==token||revision!==reminderRevision)return;reminderIds=new Set(value.items.filter(i=>i.enabled).map(i=>i.eventId));remindersReady=true;reminderAt=Date.now();}catch{if(accountSession()?.csrf===token){remindersReady=true;reminderAt=0;}}finally{if(reminderTask===task)reminderTask=null;if(accountSession()?.csrf===token)paintReminders();}})();reminderTask=task;return task;
 }
 async function toggleReminder(button){if(button.disabled||button.dataset.saving==='true'||reminderSaving)return;if(!accountSession()){toast('Zaloguj się, aby otrzymać powiadomienie o wydarzeniu.');window.RawCraftAccount?.open();return;}const token=accountSession().csrf,eventId=button.dataset.eventReminder,enabled=button.getAttribute('aria-pressed')!=='true';reminderSaving=true;reminderRevision++;button.dataset.saving='true';button.disabled=true;button.setAttribute('aria-busy','true');
  try{const value=await reminderApi({eventId,enabled});if(accountSession()?.csrf!==token)return;reminderIds=new Set(value.items.filter(i=>i.enabled).map(i=>i.eventId));reminderOwner=token;remindersReady=true;reminderAt=Date.now();toast(enabled?'Powiadomienie o rozpoczęciu wydarzenia włączone.':'Powiadomienie o wydarzeniu wyłączone.');window.dispatchEvent(new CustomEvent('rawcraft:notifications-change'));}catch(error){toast(error.message);}finally{reminderSaving=false;delete button.dataset.saving;button.disabled=false;button.removeAttribute('aria-busy');paintReminders();if(button.isConnected){button.classList.remove('is-confirmed');void button.offsetWidth;button.classList.add('is-confirmed');}}
 }
 async function openFromNotification(id){const dialog=document.querySelector('#modal'),wasOpen=dialog.open;try{const r=await fetch('/api/events',{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error();const value=await r.json();if(!Array.isArray(value.items)||!Number.isSafeInteger(value.serverTime))throw Error();data=value;fetchedAt=Date.now();offset=value.serverTime-fetchedAt;}catch{/* Pozostaje ostatni znany plan. */}if(wasOpen&&!dialog.open)return;plan(id);if(!entries().some(i=>i.id===id))toast('To wydarzenie już się zakończyło. Sprawdź pozostałe terminy.');}


 // ---- /plan: the whole week from Survival, by day, with nights of contracts, buy-back rotations and boosts --------
 const CATEGORIES={wydarzenia:{label:'Wydarzenia',types:null},noce:{label:'Noce zleceń',types:['noc']},skup:{label:'Skup i boosty',types:['rotacja','boost','skup']},wymiana:{label:'Wymiana',types:['wymiana']},otchlan:{label:'Otchłań',types:['otchlan']},bank:{label:'Bank serwera',types:['bank']},tydzien:{label:'Tydzień',types:['strefa','podsumowanie']},klucze:{label:'Deszcz kluczy',types:['deszcz-kluczy']}};
 const KIND={noc:'Noc zleceń',rotacja:'Rotacja skupu',boost:'Boost',skup:'Skup',wymiana:'Wymiana',otchlan:'Otchłań',strefa:'Wojna o Strefę',podsumowanie:'Podsumowanie',bank:'Bank serwera','deszcz-kluczy':'Deszcz kluczy'};
 const categoryOf=item=>Object.entries(CATEGORIES).find(([,c])=>c.types?.includes(item.type))?.[0]||'wydarzenia';
 const night=item=>{if(item.type==='wymiana')return false;try{const h=Number(new Intl.DateTimeFormat('en-GB',{timeZone:data?.timeZone||'Europe/Warsaw',hour:'2-digit',hourCycle:'h23'}).format(item.startsAt));return h>=21||h<6;}catch{return false;}};
 /** Opisy ze wspólnego pliku wydarzenia-opisy.js: ten sam tekst przy terminie i w spisie wszystkich wydarzeń. */
 const guideOf=type=>window.RawCraftEventGuides?.all.find(g=>g.types.includes(type));
 const guideLists=g=>`<div class="plan-guide-lists"><div><h4>Jak wziąć udział</h4><ol>${g.steps.map(t=>`<li>${safe(t)}</li>`).join('')}</ol></div><div><h4>Co zdobędziesz</h4><ul>${g.rewards.map(t=>`<li>${safe(t)}</li>`).join('')}</ul>${g.command?`<p class="plan-guide-command">W grze: <code>${safe(g.command)}</code></p>`:''}</div></div>`;
 /** Wszystkie wydarzenia serwera, także te, których nie ma w najbliższym tygodniu. */
 function renderCatalog(){
  const host=page?.catalog,guides=window.RawCraftEventGuides;if(!host||!guides)return;
  const rows=entries(),status=feedStatus();
  const next=g=>{const item=rows.filter(i=>g.types.includes(i.type)&&i.status!=='paused').sort((a,b)=>(a.status==='active'?0:1)-(b.status==='active'?0:1)||a.startsAt-b.startsAt)[0];
   if(!item)return `<span class="event-guide-when">${safe(g.when)}</span>`;
   return `<span class="event-guide-when">${safe(g.when)}</span><button type="button" class="event-guide-next ${status==='live'&&item.status==='active'?'is-active':''}" data-plan-goto="${safe(item.id)}">${status==='live'&&item.status==='active'?'Trwa teraz':'Najbliżej: '+safe(date(item.startsAt))}</button>`;};
  const key=JSON.stringify([status,rows.map(i=>[i.id,i.status])]);if(page.catalogKey===key)return;page.catalogKey=key;
  const opened=new Set([...host.querySelectorAll('details[open]')].map(d=>d.dataset.guide));
  host.innerHTML=`<header class="event-guides-head"><h2>Wszystkie wydarzenia na RawCraft</h2><p>Kliknij wydarzenie, a zobaczysz, co zrobić i co możesz zdobyć.</p></header>`+guides.groups.map(group=>`<section class="event-guides-group"><h3>${safe(group.title)}</h3><p>${safe(group.about)}</p><div class="event-guides-grid">${guides.all.filter(g=>g.group===group.id).map(g=>`<details class="event-guide event-guide--${safe(g.group)}" data-guide="${safe(g.id)}" ${opened.has(g.id)?'open':''}><summary><span class="plan-symbol">${svg(eventIcon(g.types[0]))}</span><span class="event-guide-copy"><strong>${safe(g.title)}</strong><span>${safe(g.about)}</span></span><span class="event-guide-chevron" aria-hidden="true">⌄</span></summary><div class="event-guide-body">${guideLists(g)}<div class="event-guide-foot">${next(g)}</div></div></details>`).join('')}</div></section>`).join('');
 }
 let page=null;
 function openPlanPage(selected){
  const target='/plan'+(selected?'?e='+encodeURIComponent(selected):'');
  if(window.RawCraftNavigation?.navigate(target))return;location.href=target;
 }
 function renderPage(){
  if(!page||!page.host.isConnected)return;
  renderCatalog();
  const rows=entries(),status=feedStatus();
  const shown=rows.filter(item=>page.filter==='all'||categoryOf(item)===page.filter||page.filter==='noc-pora'&&night(item)).sort((a,b)=>(a.status==='active'?0:1)-(b.status==='active'?0:1)||a.startsAt-b.startsAt);
  const key=JSON.stringify([status,page.filter,shown.map(i=>[i.id,i.status,i.startsAt,i.endsAt,i.title])]);
  if(page.key===key){updateTimes();return;}page.key=key;
  const counts={all:rows.length,'noc-pora':rows.filter(night).length};for(const id of Object.keys(CATEGORIES))counts[id]=rows.filter(i=>categoryOf(i)===id).length;
  const filters=[['all','Wszystko'],...Object.entries(CATEGORIES).map(([id,c])=>[id,c.label]),['noc-pora','Nocą 21–6']].filter(([id])=>id==='all'||counts[id]).map(([id,label])=>`<button type="button" class="plan-filter ${page.filter===id?'is-on':''}" data-plan-filter="${id}" aria-pressed="${page.filter===id}">${safe(label)} <b>${counts[id]}</b></button>`).join('');
  const days=new Map();for(const item of shown){const start=item.status==='active'?now():item.startsAt;const k=dayKey(start);if(!days.has(k))days.set(k,{time:start,items:[]});days.get(k).items.push(item);}
  const source=status==='live'?'Na żywo z serwera Survival':status==='stale'?'Ostatni znany plan · czekamy na serwer':'Czekamy na terminarz z serwera';
  const card=item=>{const active=status==='live'&&item.status==='active',kind=KIND[item.type];
   const extra=['rewards','requirements'].map(name=>Array.isArray(item[name])&&item[name].length?`<div class="plan-extra"><h4>${name==='rewards'?item.type==='wymiana'?'Na przykład':'Nagrody':'Wymagania'}</h4><ul>${item[name].map(t=>'<li>'+safe(t)+'</li>').join('')}</ul></div>`:'').join('');
   return `<li class="plan-item plan-item--${safe(categoryOf(item))} ${active?'is-active':''} ${page.selected===item.id?'is-selected':''}" id="plan-${safe(item.id).replace(/[^a-zA-Z0-9_-]/g,'-')}">
    <div class="plan-time"><time datetime="${new Date(item.startsAt).toISOString()}">${hour(item.startsAt)}</time><span>${hour(item.endsAt)}</span></div>
    <div class="plan-symbol">${svg(eventIcon(item.type))}</div>
    <div class="plan-copy"><div class="plan-tags">${kind?`<span class="plan-tag">${safe(kind)}</span>`:'<span class="plan-tag plan-tag--event">Wydarzenie</span>'}${night(item)?`<span class="plan-tag plan-tag--night">${svg('moon')}Nocą</span>`:''}${item.seasonal?'<span class="plan-tag">Sezonowe</span>':''}</div>
     <h3>${safe(item.title)}</h3>${item.description?`<p>${safe(item.description)}</p>`:''}${extra}${guideOf(item.type)?`<details class="plan-guide" data-plan-guide="${safe(item.id)}" ${page.opened.has(item.id)?'open':''}><summary>Jak wziąć udział i co zdobędziesz</summary>${guideLists(guideOf(item.type))}</details>`:''}
     ${active?`<div class="plan-progress" role="progressbar" aria-label="Postęp" aria-valuemin="0" aria-valuemax="100" data-event-progress="${safe(item.id)}"><i></i></div>`:''}</div>
    <div class="plan-side"><span class="event-state ${active?'is-active':item.status==='paused'?'is-paused':''}">${stateLabel(item)}</span><span class="plan-left" data-event-time="${safe(item.id)}">${timeLabel(item)}</span><span class="plan-length">${duration(item)}</span>${reminderMarkup(item)}</div></li>`;};
  const body=shown.length?[...days.values()].map(day=>`<section class="plan-day"><h2>${safe(dayLabel(day.time))}</h2><ol>${day.items.map(card).join('')}</ol></section>`).join('')
   :`<div class="plan-empty">${status==='live'?'W tej kategorii nic nie zaplanowano na najbliższe 7 dni.':'Terminarz pojawi się, gdy serwer Survival przekaże plan.'}</div>`;
  page.host.innerHTML=`<div class="plan-head"><span class="events-agenda-source ${status==='live'?'is-live':''}">${source}</span><span class="plan-hint">W grze: <code>/wydarzenia</code> · godziny czasu polskiego</span></div><div class="plan-filters" role="toolbar" aria-label="Filtr planu">${filters}</div><div class="plan-days">${body}</div>`;
  updateProgress();loadReminders();
  if(page.selected&&!page.scrolled){const el=document.getElementById('plan-'+page.selected.replace(/[^a-zA-Z0-9_-]/g,'-'));if(el){page.scrolled=true;el.scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'});}}
 }
 async function fetchPage(){
  if(!page||page.fetching)return;page.fetching=true;
  try{const response=await fetch('/api/events',{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(7000),headers:{Accept:'application/json'}});if(!response.ok)throw Error();const value=await response.json();if(!['live','stale','unavailable'].includes(value.status)||!Number.isSafeInteger(value.serverTime)||!Array.isArray(value.items))throw Error();data=value;fetchedAt=Date.now();offset=value.serverTime-fetchedAt;}
  catch{if(data)data={...data,status:'stale'};}
  finally{if(page){page.fetching=false;page.key='';renderPage();}}
 }
 function mountPage(){
  const host=main.querySelector('[data-plan-page]');
  if(!host){if(page){clearInterval(page.timer);page=null;}return;}
  if(page?.host===host)return;
  if(page)clearInterval(page.timer);
  page={host,catalog:main.querySelector('[data-event-guides]'),opened:new Set(),filter:'all',key:'',selected:new URLSearchParams(location.search).get('e'),scrolled:false,fetching:false,timer:0,last:0};
  renderPage();fetchPage();
  page.timer=setInterval(()=>{if(!page)return;if(!document.hidden&&Date.now()-fetchedAt>15000)fetchPage();else renderPage();},1000);
 }
 async function refresh(state){
  if(current!==state||state.fetching)return;clearTimeout(state.timer);
  if(document.hidden||!state.visible){state.timer=setTimeout(()=>refresh(state),15000);return;}
  state.fetching=true;const controller=new AbortController();state.controller=controller;const timeout=setTimeout(()=>controller.abort(),7000);
  try{const response=await fetch('/api/events',{cache:'no-store',credentials:'omit',signal:controller.signal,headers:{Accept:'application/json'}});if(!response.ok)throw Error();const value=await response.json();if(!['live','stale','unavailable'].includes(value.status)||!Number.isSafeInteger(value.serverTime)||!Array.isArray(value.items))throw Error();data=value;fetchedAt=Date.now();offset=value.serverTime-fetchedAt;if(current===state)render(state);}
  catch{if(current===state&&data){data={...data,status:'stale'};render(state);}}
  finally{clearTimeout(timeout);state.fetching=false;if(current===state){state.controller=null;state.timer=setTimeout(()=>refresh(state),15000);}}
 }
 function mount(){
  if(current&&!current.host.isConnected){clearTimeout(current.timer);clearInterval(current.clock);current.controller?.abort();current.resize?.disconnect();current.visibility?.disconnect();current=null;}
  const hero=main.querySelector('.home-intro .hero');if(!hero||current)return;
  const host=document.createElement('section');host.className='events-strip';host.setAttribute('aria-label','Wydarzenia na serwerze');
  host.innerHTML=`<span class="events-strip-label">${svg('calendar')}<span>Wydarzenia</span></span><div class="events-viewport"><div class="events-track"></div></div><div class="events-actions"><button class="events-pause" type="button" aria-label="Zatrzymaj przewijanie" aria-pressed="false" hidden>${svg('pause')}</button><button class="events-plan-button" type="button" data-events-plan>Plan ${svg('arrow')}</button></div>`;
  hero.closest('.home-intro').append(host);
  const content=main.querySelector('.home-content');let agenda=null;
  const state={host,agenda,card:main.querySelector('.events-tile'),key:'',visible:true,visibleNodes:new Set(),fetching:false,timer:0,clock:0,controller:null,resize:null,visibility:null};current=state;
  if(typeof ResizeObserver==='function')state.resize=new ResizeObserver(()=>measure(state));
  if(typeof IntersectionObserver==='function'){state.visibility=new IntersectionObserver(entries=>{for(const entry of entries){const visible=entry.isIntersecting;visible?state.visibleNodes.add(entry.target):state.visibleNodes.delete(entry.target);if(entry.target===host){host.classList.toggle('is-in-view',visible);if(visible)host.classList.add('events-entered');}}state.visible=state.visibleNodes.size>0;if(state.visible&&Date.now()-fetchedAt>15000)refresh(state);});state.visibility.observe(host);if(state.card)state.visibility.observe(state.card);}else host.classList.add('is-in-view','events-entered');
  host.querySelector('.events-pause').addEventListener('click',event=>{const button=event.currentTarget,paused=button.getAttribute('aria-pressed')!=='true';button.setAttribute('aria-pressed',String(paused));button.setAttribute('aria-label',paused?'Wznów przewijanie':'Zatrzymaj przewijanie');button.innerHTML=svg(paused?'play':'pause');host.classList.toggle('is-paused',paused);});
  render(state);state.clock=setInterval(()=>render(state),1000);refresh(state);
 }
 async function copyCommand(button){
  if(button.disabled)return;button.disabled=true;button.setAttribute('aria-busy','true');
  try{
   if(!navigator.clipboard?.writeText)throw Error();await navigator.clipboard.writeText('/wydarzenia');
   if(!button.isConnected)return;clearTimeout(button.copyTimer);button.classList.add('is-copied');button.setAttribute('aria-label','Skopiowano komendę wydarzeń');button.innerHTML=svg('check')+'<span>Skopiowano</span>';toast('Skopiowano /wydarzenia.');
   button.copyTimer=setTimeout(()=>{if(!button.isConnected)return;button.classList.remove('is-copied');button.setAttribute('aria-label','Skopiuj komendę wydarzeń');button.innerHTML=svg('copy')+'<span>Kopiuj</span>';},2400);
  }catch{toast('Nie udało się skopiować. Wpisz /wydarzenia w grze.');}
  finally{button.disabled=false;button.removeAttribute('aria-busy');}
 }
 document.addEventListener('click',event=>{const expand=event.target.closest('[data-event-expand]');if(expand){expandEvent(expand);return;}const reminder=event.target.closest('[data-event-reminder]');if(reminder){toggleReminder(reminder);return;}const item=event.target.closest('[data-event-detail]');if(item){openPlanPage(item.dataset.eventDetail);return;}if(event.target.closest('[data-events-plan]'))openPlanPage();const goto=event.target.closest('[data-plan-goto]');if(goto&&page){page.filter='all';page.selected=goto.dataset.planGoto;page.scrolled=false;page.key='';renderPage();}const filter=event.target.closest('[data-plan-filter]');if(filter&&page){page.filter=filter.dataset.planFilter;page.key='';renderPage();}const copy=event.target.closest('[data-events-copy]');if(copy)copyCommand(copy);});
 // Zapamiętuje rozwinięte opisy: lista rysuje się od nowa, gdy zmieni się plan albo filtr.
 document.addEventListener('toggle',event=>{const id=event.target.dataset?.planGuide;if(id&&page)event.target.open?page.opened.add(id):page.opened.delete(id);},true);
 window.addEventListener('rawcraft:account-change',()=>loadReminders(true));
 window.RawCraftEvents={open:openFromNotification};
 new MutationObserver(records=>{if(records.some(r=>r.target===main)){mount();mountPage();}}).observe(main,{childList:true});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&current)refresh(current);});
 reduced.addEventListener('change',()=>{if(current)measure(current);});mount();mountPage();
})();
