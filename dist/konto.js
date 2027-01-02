(() => {
  'use strict';
  let player = null, csrf = '', loginTimer, generation = 0, busy = false, orderTimer;
  let availability = { loginMode: 'core-v1', loginEnabled: false, paymentsEnabled: false, recent: [] };
  let menuOpen=false,menuAnimation;
  const balanceAnimations=new WeakMap();
  const loginSymbol='<svg class="icon account-login-symbol" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 4h10v16H10M3 12h12m-4-4 4 4-4 4"/></svg>';
  const refreshSymbol='<svg class="icon account-refresh-symbol" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10a8 8 0 0 0-13.7-3.7L3 9m0-5v5h5M4 14a8 8 0 0 0 13.7 3.7L21 15m0 5v-5h-5"/></svg>';
  function menuBalance(animate=false,reset=false){
    document.querySelectorAll('[data-menu-balance]').forEach(el=>{
      const previous=balanceAnimations.get(el);if(previous)cancelAnimationFrame(previous.frame);
      if(!player){el.textContent='—';balanceAnimations.delete(el);return;}
      const target=player.balanceGrosze,from=animate?(reset?0:previous?.value??Number(el.dataset.balanceValue||0)):target;
      el.setAttribute('aria-label',money(target/100));
      if(!animate||typeof requestAnimationFrame!=='function'||document.hidden||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){el.textContent=money(target/100);el.dataset.balanceValue=target;balanceAnimations.delete(el);return;}
      const state={frame:0,value:from,start:0};balanceAnimations.set(el,state);
      function tick(now){
        if(!el.isConnected||!menuOpen){el.textContent=money(target/100);balanceAnimations.delete(el);return;}
        if(!state.start)state.start=now;
        const progress=Math.min(1,(now-state.start)/1050),ease=1-Math.pow(1-progress,3);
        state.value=Math.round(from+(target-from)*ease);el.textContent=money(state.value/100);el.dataset.balanceValue=state.value;
        if(progress<1)state.frame=requestAnimationFrame(tick);else balanceAnimations.delete(el);
      }
      el.textContent=money(from/100);state.frame=requestAnimationFrame(tick);
    });
  }
  let sessionTimer,sessionDeadline=0;
  function expireSession(message='Sesja wygasła. Zaloguj się ponownie kodem z gry.'){
    clearTimeout(sessionTimer);sessionDeadline=0;
    if(!player)return;
    player=null;csrf='';generation++;clearTimeout(loginTimer);
    window.RawCraftShop?.clearConsents();closeMenu();render();
    if(modal.open)open();
    toast(message);
  }
  function scheduleSession(data){
    clearTimeout(sessionTimer);sessionDeadline=0;
    if(!player||!Number.isSafeInteger(data.sessionExpiresAt))return;
    const serverTime=Number.isSafeInteger(data.serverTime)?data.serverTime:Date.now();
    const remaining=Math.max(0,data.sessionExpiresAt-serverTime);
    sessionDeadline=Date.now()+remaining;
    if(!remaining){expireSession();return;}
    sessionTimer=setTimeout(expireSession,remaining);
  }
  const rankTitle=value=>{const text=String(value||'').replace(/§[0-9a-fk-orx]/gi,'').trim();return text.toLocaleLowerCase('pl-PL')==='wlasciciel'?'Właściciel':text?text[0].toLocaleUpperCase('pl-PL')+text.slice(1):'—';};
  const skinMarkup=(mode,classes='')=>`<span class="skin-stage ${classes}"><span class="skin-placeholder" aria-hidden="true">${icon('user')}</span><canvas data-skin="${mode}" width="${mode==='head'?96:320}" height="${mode==='head'?96:440}" role="img" aria-label="Skin gracza ${esc(player?.nickname||'Minecraft')}"></canvas></span>`;
  function paintSkins(){if(player)window.RawCraftSkins?.paint(document,player.skin);else window.RawCraftSkins?.paintGuest(document);}
  function closeMenu(focus=false){
    const menu=document.querySelector('#account-menu'),toggle=document.querySelector('[data-account="toggle"]');menuOpen=false;toggle?.setAttribute('aria-expanded','false');
    menuAnimation?.cancel();if(!menu)return;menu.inert=true;
    const finish=()=>{if(!menuOpen)menu.hidden=true;};
    if(menu.animate&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){menuAnimation=menu.animate([{opacity:1,transform:'translateY(0) scale(1)'},{opacity:0,transform:'translateY(-5px) scale(.98)'}],{duration:140,easing:'ease-in'});menuAnimation.finished.then(finish).catch(()=>{});}else finish();
    if(focus)toggle?.focus();
  }
  function toggleMenu(){
    const menu=document.querySelector('#account-menu'),toggle=document.querySelector('[data-account="toggle"]');if(!menu)return;
    if(menuOpen){closeMenu();return;}menuAnimation?.cancel();menuOpen=true;menu.hidden=false;menu.inert=false;toggle?.setAttribute('aria-expanded','true');
    if(menu.animate&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)menuAnimation=menu.animate([{opacity:0,transform:'translateY(-7px) scale(.98)'},{opacity:1,transform:'translateY(0) scale(1)'}],{duration:210,easing:'cubic-bezier(.2,.8,.2,1)'});
    paintSkins();
    menuBalance(true,true);
  }
  async function api(path, data, token = csrf) {
    let response;
    try { response = await fetch('/api' + path, { method: data === undefined ? 'GET' : 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': token }, body: data === undefined ? undefined : JSON.stringify(data), signal: AbortSignal.timeout(15000), cache: 'no-store' }); }
    catch { throw Error('Nie udało się połączyć z serwerem. Spróbuj ponownie.'); }
    let result;
    try { result = await response.json(); } catch { throw Error('Połączenie kont Minecraft będzie dostępne po uruchomieniu serwera strony.'); }
    if (!response.ok) throw Object.assign(Error(result.error || 'Nie udało się wykonać operacji.'), { status: response.status });
    return result;
  }
  const stale = () => !player || player.syncPending || Date.now() - player.updatedAt > 300000;
  function render() {
    syncCheckoutFields();
    document.querySelectorAll('[data-admin-link]').forEach(el=>el.hidden=player?.canAdmin!==true);
    const header = document.querySelector('#header-nickname');
    if (header) header.textContent = player?.nickname || 'Twój profil';
    const trigger=document.querySelector('[data-account="toggle"]');
    if(trigger){trigger.classList.toggle('is-signed-in',!!player);trigger.setAttribute('aria-label',player?'Konto Minecraft: '+player.nickname+' — zalogowano':'Twój profil — zaloguj się');}
    document.querySelectorAll('[data-account-session]').forEach(el=>{el.hidden=false;el.textContent=player?'Zalogowano':'Niezalogowano';});
    const name = document.querySelector('#profile-nickname');
    if (name) name.textContent = player?.nickname || 'Cześć, graczu!';
    for (const [selector, value] of [
      ['[data-profile-balance]', player ? money(player.balanceGrosze / 100) : '—'],
      ['[data-profile-rank]', player ? rankTitle(player.rank) : '—'],
      ['[data-profile-playtime]', player ? Math.floor(player.playSeconds / 3600) + 'h' : '—'],
      ['[data-profile-kills]', player?.rawcoins ? coinText(player.rawcoins.balanceGrosze) : '—']
    ]) document.querySelectorAll(selector).forEach(el => el.textContent = value);
    for(const [selector,value]of [['[data-menu-name]',player?.nickname||'Witaj na RawCraft'],['[data-menu-rank]',player?rankTitle(player.rank):'Połącz konto Minecraft']])document.querySelectorAll(selector).forEach(el=>el.textContent=value);
    menuBalance(menuOpen);
    document.querySelectorAll('.account-refresh').forEach(button=>{if(!button.dataset.refreshSymbol){button.innerHTML=refreshSymbol;button.dataset.refreshSymbol='true';}});
    document.querySelectorAll('[data-account-member]').forEach(el=>el.hidden=!player);document.querySelectorAll('[data-account-guest]').forEach(el=>el.hidden=!!player);
    document.querySelectorAll('[data-account-tools]').forEach(el=>el.hidden=!player);
    document.querySelectorAll('[data-account-head]').forEach(el=>{const key=player?player.skin?.texture||'member':'guest-head-v1';if(el.dataset.texture!==key){el.dataset.texture=key;el.innerHTML=player?skinMarkup('head'):(window.RawCraftSkins?.guestMarkup('head')||'<span aria-hidden="true">?</span>');}});
    const stage=document.querySelector('.avatar-stage');
    if(stage){const key=player?player.skin?.texture||'pending':'guest-v1';if(stage.dataset.texture!==key){stage.dataset.texture=key;stage.innerHTML=player?skinMarkup('body','skin-home'):(window.RawCraftSkins?.guestMarkup()||skinMarkup('body','skin-home'));}}
    paintSkins();
    const thirdLabel = document.querySelector('[data-profile-third-label]');
    if (thirdLabel) thirdLabel.textContent = 'RawCoins';
    const caption = document.querySelector('.profile-caption');
    if (caption) {
      caption.classList.toggle('is-signed-out', !player); caption.classList.toggle('is-stale', !!player && stale());
      caption.innerHTML = '<span class="live-dot"></span>' + (!player ? 'Zaloguj się przez Minecrafta' : stale() ? 'Ostatnia synchronizacja' : 'Konto połączone');
    }
    const edit = document.querySelector('.profile-edit'); if (edit) edit.textContent = player ? 'Otwórz profil' : 'Zaloguj się';
    renderRecent();
    window.RawCraftRankings?.updatePosition();
    window.dispatchEvent(new Event('rawcraft:account-change'));
  }
  function renderRecent(){
    const panel = document.querySelector('.activity-panel');
    if (panel && !panel.querySelector('.recent-purchases')) {
      panel.querySelectorAll('.purchase').forEach(el => el.remove());
      const rows = document.createElement('div'); rows.className = 'recent-purchases'; panel.querySelector('.activity-link').before(rows);
    }
    const rows = panel?.querySelector('.recent-purchases');
    if(rows&&window.RawCraftRecent)window.RawCraftRecent.render(rows,availability.recent);
    else if (rows) rows.innerHTML = availability.recent.length ? availability.recent.map(order => `<div class="purchase"><span class="item-icon gold">${icon('chest')}</span><div><strong>${esc(order.nickname)}</strong><small>${esc(order.items.join(', '))}</small></div><div class="purchase-price">${money(order.amountGrosze / 100)}<small>${new Date(order.paidAt).toLocaleDateString('pl-PL')}</small></div></div>`).join('') : '<p class="recent-empty">Tutaj pojawią się ostatnie zakupy graczy.</p>';
  }
  let shopRefreshing=false;
  async function refreshShop(){
    if(shopRefreshing)return;
    shopRefreshing=true;
    try{availability=await api('/shop');renderRecent();}catch{availability.paymentsEnabled=false;}
    finally{shopRefreshing=false;window.dispatchEvent(new CustomEvent('rawcraft:promotion',{detail:availability.promotion||null}));}
  }
  async function refresh() {
    const previousPlayer=player?.uuid,shopRequest=refreshShop();
    try { const data = await api('/me'); player = data.player; csrf = data.csrf; scheduleSession(data); }
    catch (error) { if (error.status === 401) { expireSession(sessionDeadline>Date.now()?'Twoja sesja została zakończona. Zaloguj się ponownie.':undefined);player=null;csrf=''; } }
    await shopRequest;render();
    if(previousPlayer&&player?.uuid!==previousPlayer&&modal.open){if(player&&document.querySelector('.account-history-view'))openHistory();else open();}
  }
  function errorText(message) { return `<div class="form-notice form-notice-error" role="alert"><span class="form-notice-icon" aria-hidden="true">${icon('info')}</span><span>${esc(message)}</span></div>`; }
  const loginCodeLength=8,loginCodeGroup=4;
  const codeCharacters=value=>String(value).replace(/[^A-Za-z0-9]/g,'');
  function setLoginCode(field,value,position=codeCharacters(value).length){
    const raw=codeCharacters(value).slice(0,loginCodeLength),offset=Math.min(position,raw.length);
    field.value=raw.length>=loginCodeGroup?raw.slice(0,loginCodeGroup)+'-'+raw.slice(loginCodeGroup):raw;
    const caret=offset+(offset>=loginCodeGroup?1:0);
    field.setSelectionRange(caret,caret);
  }
  function normalizeLoginCode(field){
    const position=codeCharacters(field.value.slice(0,field.selectionStart??field.value.length)).length;
    setLoginCode(field,field.value,position);
  }
  function nicknameError(value) {
    if (!value) return 'Wpisz swój nick z Minecrafta.';
    if (!/^[A-Za-z0-9_]+$/.test(value)) return 'Nick może zawierać tylko litery A–Z, cyfry i znak podkreślenia (_).';
    if (value.length < 3 || value.length > 16) return 'Nick musi mieć od 3 do 16 znaków.';
    return '';
  }
  const profileTabs=view=>`<nav class="account-view-tabs" aria-label="Widok profilu"><button type="button" data-account="details" ${view==='overview'?'aria-current="page"':''}>${icon('profile')}Przegląd</button><button type="button" data-account="rawcoins" ${view==='rawcoins'?'aria-current="page"':''}>${icon('reward')}RawCoins</button><button type="button" data-account="history" ${view==='history'?'aria-current="page"':''}>${icon('receipt')}Doładowania</button></nav>`;
  const coinNumber=grosze=>new Intl.NumberFormat('pl-PL',{minimumFractionDigits:2,maximumFractionDigits:2}).format(grosze/100);
  const coinText=grosze=>coinNumber(grosze)+' RC';
  const coinDelta=grosze=>(grosze>0?'+':grosze<0?'−':'')+coinNumber(Math.abs(grosze))+' RC';
  const coinReasons={daily:'Codzienne wejście',playtime:'Czas gry',playtime_recovery:'Czas gry (podwójnie)',prezent:'Prezent w Lobby',prezenty:'Bonus za wszystkie prezenty',parkour:'Parkour',parkour_dnia:'Parkour dnia',parkour_tydzien:'Nagroda tygodnia — parkour',kolo:'Koło fortuny',klucz:'Klucz do skrzyni Lobby',skrzynia:'Skrzynia w Lobby','skrzynia-rc':'Wygrana ze skrzyni',duplikat:'Zwrot za duplikat',transfer:'Przelew RawCoins',outage_recovery:'Rekompensata'};
  const coinModes={lobby:'Lobby',survival:'Survival',duels:'Duels',skyblock:'Skyblock',bedwars:'BedWars',creative:'Creative'};
  const coinReason=code=>{if(coinReasons[code])return coinReasons[code];const m=/^(playtime(?:_recovery)?):([a-z0-9_-]+)$/.exec(code||'');if(!m)return 'Zmiana salda';const mode=coinModes[m[2]]||m[2].charAt(0).toUpperCase()+m[2].slice(1);return coinReasons[m[1]]+' · '+mode};
  const coinWhen=at=>new Intl.DateTimeFormat('pl-PL',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}).format(new Date(at));
  const coinIcon=()=>icon('reward');
  function coinChart(days){
    const peak=Math.max(...days,1),labels=days.map((_,i)=>new Intl.DateTimeFormat('pl-PL',{weekday:'short'}).format(new Date(Date.now()-(6-i)*86400000)).replace('.',''));
    return `<div class="coin-chart" role="img" aria-label="Zarobione RawCoins w ostatnich 7 dniach: ${days.map((d,i)=>labels[i]+' '+coinText(d)).join(', ')}">${days.map((d,i)=>`<div class="coin-chart-day${i===6?' is-today':''}"><span class="coin-chart-bar" style="height:${d>0?Math.max(8,Math.round(d/peak*64)):3}px"></span><small>${esc(labels[i])}</small></div>`).join('')}</div>`;
  }
  function coinRows(history,filter){
    const rows=history.filter(r=>filter==='in'?r.amount>0:filter==='out'?r.amount<0:true);
    if(!rows.length)return `<p class="coin-empty">${filter==='out'?'Jeszcze nic nie wydano.':filter==='in'?'Jeszcze nic nie zarobiono.':'Tu pojawią się Twoje RawCoins, gdy zaczniesz grać.'}</p>`;
    return `<ol class="coin-list">${rows.map(r=>`<li><div><strong>${esc(coinReason(r.reason))}</strong><time datetime="${new Date(r.at).toISOString()}">${esc(coinWhen(r.at))}</time></div><span class="coin-amount ${r.amount>0?'is-in':'is-out'}">${coinDelta(r.amount)}</span></li>`).join('')}</ol>`;
  }
  function openRawcoins(){
    if(!player){open();return;}
    generation++;clearTimeout(loginTimer);closeMenu();
    const coins=player.rawcoins;
    if(!coins){openModal(`${profileTabs('rawcoins')}<div class="coin-hero"><span class="coin-hero-label">${coinIcon()} RAWCOINS</span><p class="coin-empty">Saldo RawCoins jest chwilowo niedostępne. Odśwież dane za chwilę.</p></div><div class="account-actions"><button class="button button-outline" data-account="refresh-coins">${refreshSymbol}Odśwież dane</button></div>`);return;}
    const today=coins.earnedDays[6]||0;
    openModal(`${profileTabs('rawcoins')}<div class="coin-hero"><div class="coin-hero-top"><span class="coin-hero-label">${coinIcon()} RAWCOINS</span><small>wszystkie tryby</small></div><div class="coin-hero-value"><strong>${coinNumber(coins.balanceGrosze)}</strong><span>RC</span>${today>0?`<em>+${coinNumber(today)} dziś</em>`:''}</div>${coinChart(coins.earnedDays)}<small class="coin-hero-note">Ostatnie 7 dni, zarobione RC</small></div><div class="coin-filters" role="group" aria-label="Filtr historii">${[['all','Wszystko'],['in','Zarobione'],['out','Wydane']].map(([k,l])=>`<button type="button" data-account="coins-filter" data-filter="${k}" ${k==='all'?'aria-pressed="true"':'aria-pressed="false"'}>${l}</button>`).join('')}</div><div data-coin-rows>${coinRows(coins.history,'all')}</div><p class="coin-foot">RawCoins zdobywasz grając na każdym trybie. Nie można ich kupić ani wypłacić.</p>`);
  }

  const orderLabels={creating:'Przygotowywanie',pending:'Oczekuje na płatność',verification:'Weryfikacja',paid:'Czeka na dostarczenie',fulfilled:'Dostarczono',cancelled:'Zamknięty test'};
  const orderDate=value=>new Intl.DateTimeFormat('pl-PL',{dateStyle:'medium',timeStyle:'short'}).format(new Date(value));
  function historyRow(order){
    const state=Object.hasOwn(orderLabels,order.status)?order.status:'unknown';
    const delivered=state==='fulfilled',paid=delivered||state==='paid';
    return `<li class="order-history-row"><article><div class="order-history-row-top"><div class="order-history-title"><span class="order-history-icon" aria-hidden="true">${icon('receipt')}</span><div><h3>Doładowanie portfela</h3><time datetime="${new Date(order.createdAt).toISOString()}">${esc(orderDate(order.createdAt))}</time></div></div><strong class="order-history-amount">${money(order.amountGrosze/100)}</strong></div><div class="order-history-tags"><span class="order-state order-state--${state}"><span aria-hidden="true">${icon(delivered?'check':'clock')}</span>${orderLabels[state]||'Sprawdź status'}</span>${order.test?'<span class="order-test-label">Płatność testowa</span>':''}</div><dl class="order-history-credit"><div><dt>Bonus</dt><dd>${order.bonusGrosze>0?'+':''}${money(order.bonusGrosze/100)}</dd></div><div><dt>${delivered?'Dodano do portfela':paid?'Do dostarczenia':'Na portfel po płatności'}</dt><dd>${money(order.totalCreditGrosze/100)}</dd></div></dl><div class="order-history-row-bottom"><span>${delivered&&order.fulfilledAt?'Dostarczono '+esc(orderDate(order.fulfilledAt)):paid?'Płatność potwierdzona':'Status możesz sprawdzić w szczegółach'}</span><button type="button" class="text-button" data-account="order-status" data-order="${esc(order.id)}" aria-label="Szczegóły doładowania ${esc(orderDate(order.createdAt))}, ${money(order.amountGrosze/100)}">Szczegóły ${icon('arrow')}</button></div></article></li>`;
  }
  async function loadHistory(host,cursor=null){
    if(!host?.isConnected||host.dataset.loading==='true')return;
    const owner=player?.uuid;host.dataset.loading='true';host.setAttribute('aria-busy','true');
    const more=host.querySelector('[data-account="history-more"]'),feedback=host.querySelector('[data-history-feedback]');
    if(more)more.disabled=true;feedback.textContent=cursor?'Wczytywanie kolejnych doładowań…':'Wczytywanie historii…';
    try{
      const result=await api('/orders'+(cursor?'?cursor='+encodeURIComponent(cursor):''));
      if(!host.isConnected||!player||player.uuid!==owner)return;
      const list=host.querySelector('[data-history-list]');
      if(!cursor)list.replaceChildren();
      list.insertAdjacentHTML('beforeend',result.orders.map(historyRow).join(''));
      host.querySelector('[data-history-empty]').hidden=!!list.children.length;
      feedback.textContent='';host.querySelector('[data-history-skeleton]').hidden=true;
      more.hidden=!result.nextCursor;more.dataset.cursor=result.nextCursor||'';
    }catch(error){
      if(!host.isConnected)return;
      if(error.status===401){expireSession();return;}
      host.querySelector('[data-history-skeleton]').hidden=true;
      feedback.innerHTML=`${errorText(error.message)}<button class="text-button history-retry" type="button" data-account="${cursor?'history-more':'history'}" ${cursor?'data-cursor="'+esc(cursor)+'"':''}>Spróbuj ponownie ${icon('arrow')}</button>`;
    }finally{if(host.isConnected){host.dataset.loading='false';host.setAttribute('aria-busy','false');if(more)more.disabled=false;}}
  }
  function openHistory(){
    if(!player){open();return;}
    generation++;clearTimeout(loginTimer);closeMenu();
    openModal(`<section class="account-history-view"><div class="account-history-heading"><div><span class="account-profile-eyebrow">TWOJE KONTO · ${esc(player.nickname)}</span><h2 id="modal-title">Historia doładowań</h2></div></div>${profileTabs('history')}<p class="history-intro">Twoje doładowania, bonusy i status dostarczenia środków na serwer.</p><div class="order-history" data-history-host><div class="history-feedback" data-history-feedback role="status" aria-live="polite"></div><div class="history-skeleton" data-history-skeleton aria-hidden="true"><span></span><span></span></div><ol class="order-history-list" data-history-list aria-label="Twoje doładowania"></ol><div class="history-empty" data-history-empty hidden>${icon('receipt')}<h3>Tu pojawią się Twoje doładowania</h3><p>Po utworzeniu pierwszej płatności zobaczysz tutaj jej kwotę, bonus i aktualny status.</p><a class="button button-primary" href="/sklep">Przejdź do sklepu ${icon('arrow')}</a></div><button type="button" class="button button-outline history-more" data-account="history-more" hidden>Pokaż starsze ${icon('chevron')}</button></div></section>`);
    loadHistory(document.querySelector('[data-history-host]'));
  }
  function welcome(){
    if(!player)return;closeMenu();
    openModal(`<section class="account-welcome"><div class="welcome-portrait">${skinMarkup('body','skin-welcome')}<span class="welcome-halo" aria-hidden="true"></span><span class="welcome-stars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span></div><span class="account-profile-eyebrow">KONTO POŁĄCZONE</span><h2 id="modal-title">Witaj w RawCraft,<br><em>${esc(player.nickname)}!</em></h2><p>Twoja przygoda ma teraz swoje miejsce. Sprawdzaj portfel, przeglądaj doładowania i zarządzaj kontem z gry.</p><div class="welcome-actions"><button type="button" class="button button-primary" data-account="details">Zobacz swój profil ${icon('arrow')}</button><a class="button button-outline" href="/sklep">Odkryj sklep</a></div></section>`);paintSkins();
  }
  function loginCodeMarkup(){return `<h2 id="modal-title">Zaloguj się przez Minecrafta</h2><p class="account-intro">Wejdź na <strong>${esc(config.connectionAddress)}</strong>, zaloguj się w grze i wpisz <strong>/strona</strong>. Otrzymany kod wklej poniżej.</p><form class="login-form" id="minecraft-login" novalidate><label for="minecraft-code">Kod z serwera Minecraft</label><input class="input" id="minecraft-code" name="code" autocomplete="off" spellcheck="false" autocapitalize="off" minlength="9" maxlength="9" pattern="[A-Za-z0-9]{4}-[A-Za-z0-9]{4}" required placeholder="Np. 1234-5678" aria-invalid="false" aria-describedby="minecraft-code-help login-feedback"><p class="field-help" id="minecraft-code-help">Kod jest jednorazowy i ważny 5 minut. Nie udostępniaj go innym.</p><div id="login-feedback"></div><button class="button button-primary" type="submit">Połącz konto ${icon('link')}</button></form>`;}
  const discordResults={
    unlinked:{title:'Najpierw połącz konto w grze',label:'To konto Discord nie jest powiązane z graczem RawCraft.',text:'Zaloguj się najpierw na serwerze Minecraft i powiąż swoje konto Discord zgodnie z instrukcjami serwera. Po potwierdzeniu wróć tutaj i spróbuj ponownie.',symbol:'link'},
    cancelled:{title:'Logowanie zostało anulowane',label:'Nie potwierdzono konta Discord.',text:'Aby połączyć konto Minecraft ze stroną, rozpocznij ponownie logowanie i zatwierdź właściwe konto Discord.',symbol:'info'},
    expired:{title:'Potwierdzenie logowania wygasło',label:'Ta próba logowania nie jest już aktualna.',text:'Rozpocznij nową próbę. Potwierdź konto Discord, którego używasz na serwerze, a następnie wpisz świeży kod z komendy /strona.',symbol:'clock'},
    failed:{title:'Nie udało się potwierdzić konta',label:'Logowanie przez Discord nie zostało zakończone.',text:'Spróbuj ponownie. Jeżeli problem się powtarza, sprawdź, czy używasz konta Discord powiązanego z graczem na serwerze, lub skontaktuj się z administracją.',symbol:'info'}
  };
  function discordLoginMarkup(result){
    const feedback=Object.hasOwn(discordResults,result)?discordResults[result]:null;
    return `<section class="discord-login-view"><h2 id="modal-title">${esc(feedback?.title||'Połącz konto Minecraft')}</h2>${feedback?`<div class="discord-login-notice" data-discord-result="${result}" role="alert"><span class="discord-login-notice-icon" aria-hidden="true">${icon(feedback.symbol)}</span><div><strong>${esc(feedback.label)}</strong><p>${esc(feedback.text)}</p></div></div>${result==='unlinked'?`<p class="discord-login-address">Adres serwera: <strong>${esc(config.connectionAddress)}</strong></p><p class="discord-login-hint">Wybrałeś inne konto Discord? Przełącz konto na Discordzie przed kolejną próbą.</p>`:''}`:'<p class="account-intro">Potwierdź konto Discord, którego używasz na serwerze RawCraft. Następnie wpiszesz jednorazowy kod z komendy <strong>/strona</strong>.</p>'}<div data-discord-feedback></div><div class="discord-login-actions"><button type="button" class="button button-primary" data-account="discord-start"><span class="discord-button-icon">${icon('discord')}</span>${feedback?'Spróbuj ponownie z Discordem':'Kontynuuj z Discordem'} ${icon('arrow')}</button>${feedback?'<button type="button" class="text-button discord-login-help" data-action="discord">Pomoc na Discordzie</button>':''}</div></section>`;
  }
  async function openDiscordLogin(){
    const current=generation;
    openModal('<h2 id="modal-title">Zaloguj się przez Minecrafta</h2><p class="account-status account-loading" role="status">Sprawdzamy połączenie konta…</p>');
    try{
      const context=await api('/auth/context');
      if(current!==generation||!modal.open)return;
      if(context.discordVerified)openModal(loginCodeMarkup());
      else openModal(discordLoginMarkup());
    }catch(error){if(current===generation&&modal.open)openModal('<h2 id="modal-title">Połącz konto Minecraft</h2>'+errorText(error.message)+'<button type="button" class="button button-outline" data-account="login">Spróbuj ponownie</button>');}
  }
  function open(discordResult) {
    generation++; clearTimeout(loginTimer);
    if(typeof discordResult==='string'&&Object.hasOwn(discordResults,discordResult)){closeMenu();openModal(discordLoginMarkup(discordResult));return;}
    if (player) {
      closeMenu();openModal(`${profileTabs('overview')}<div class="account-profile-hero">${skinMarkup('body','skin-profile')}<div class="account-profile-identity"><span class="account-profile-eyebrow">TWÓJ PROFIL</span><h2 id="modal-title">${esc(player.nickname)}</h2><span class="account-rank-badge">${esc(rankTitle(player.rank))}</span><p>Konto połączone z RawCraft</p></div></div><div class="account-summary"><div><small>Aktualna ranga</small><strong>${esc(rankTitle(player.rank))}</strong></div><div><small>Portfel</small><strong>${money(player.balanceGrosze / 100)}</strong><em>Doładuj w sklepie</em></div><button type="button" class="account-summary-coins" data-account="rawcoins" aria-label="Pokaż historię RawCoins"><small>RawCoins</small><strong>${coinIcon()}${player.rawcoins?coinText(player.rawcoins.balanceGrosze):'—'}</strong>${player.rawcoins&&player.rawcoins.earnedDays[6]>0?'<em>+'+coinText(player.rawcoins.earnedDays[6])+' dziś</em>':'<em>Zobacz historię</em>'}</button><div><small>Czas gry</small><strong>${Math.floor(player.playSeconds/3600)}h ${Math.floor(player.playSeconds/60)%60}min</strong><em>łącznie na sieci</em></div></div><p class="account-status">Dane z serwera: ${new Date(player.updatedAt).toLocaleString('pl-PL')}${stale() ? ' · oczekiwanie na synchronizację' : ''}.</p><div class="account-actions"><a href="/sklep" class="button button-primary">Przejdź do sklepu ${icon('arrow')}</a><button class="button button-outline" data-account="refresh">${refreshSymbol}Odśwież dane</button><button class="text-button" data-account="logout">Wyloguj się</button></div>`);paintSkins();
    } else if (availability.loginMode !== 'legacy') {
      if(availability.loginProvider==='discord')openDiscordLogin();else openModal(loginCodeMarkup());
    } else {
      openModal(`<h2 id="modal-title">Zaloguj się przez Minecrafta</h2><p class="account-intro">Połącz konto z gry, aby zobaczyć swoją rangę i portfel. Wpisz nick, a następnie potwierdź logowanie na serwerze.</p><form class="login-form" id="minecraft-login" novalidate><label for="minecraft-nickname">Twój nick w Minecraft</label><input class="input" id="minecraft-nickname" name="nickname" autocomplete="username" placeholder="Np. Zizu" pattern="[A-Za-z0-9_]{3,16}" minlength="3" maxlength="16" required aria-invalid="false" aria-describedby="minecraft-nickname-help login-feedback"><p class="field-help" id="minecraft-nickname-help">3–16 znaków: litery, cyfry lub podkreślenie.</p><div id="login-feedback"></div><button class="button button-primary" type="submit">Wygeneruj kod ${icon('key')}</button></form>`);
    }
  }
  async function poll(id, expiresAt) {
    if (id !== generation || !modal.open || !document.querySelector('[data-login-wait]')) return;
    if (Date.now() >= expiresAt) { document.querySelector('[data-login-wait]').innerHTML = errorText('Kod wygasł. Zamknij okno i wygeneruj nowy.'); return; }
    try {
      const data = await api('/auth/poll', {});
      if (id !== generation || !modal.open) return;
      if (data.player) { player = data.player; csrf = data.csrf; scheduleSession(data); render(); open(); toast('Konto Minecraft zostało połączone.'); return; }
    } catch (error) {
      if (id !== generation || !modal.open) return;
      if (error.status === 410) { document.querySelector('[data-login-wait]').innerHTML = errorText(error.message); return; }
    }
    loginTimer = setTimeout(() => poll(id, expiresAt), 2500);
  }
  const checkoutDetails={nickname:window.RawCraftTopups.gameLink(location.search).nickname,email:''};
  function syncCheckoutFields(){
    const form=document.querySelector('#shop-customer');if(!form)return;
    if(!checkoutDetails.nickname&&player?.nickname&&!form.elements.nickname.value)checkoutDetails.nickname=player.nickname;
    for(const key of ['nickname','email']){const field=form.elements[key];if(document.activeElement!==field&&field.value!==checkoutDetails[key])field.value=checkoutDetails[key];}
  }
  function reviewCustomer(){
    const form=document.querySelector('#shop-customer');if(!form)return true;
    const nickname=form.elements.nickname.value.trim(),email=form.elements.email.value.trim();checkoutDetails.nickname=nickname;checkoutDetails.email=email;
    const badNick=!/^[A-Za-z0-9_]{3,16}$/.test(nickname),badEmail=email.length>254||!/^[-A-Za-z0-9.!#$%&'*+/=?^_`{|}~]+@[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?\.[A-Za-z]{2,63}$/.test(email)||email.includes('..')||email.split('@')[0].length>64;
    form.elements.nickname.setAttribute('aria-invalid',String(badNick));form.elements.email.setAttribute('aria-invalid',String(badEmail));const feedback=form.querySelector('#shop-customer-feedback');
    feedback.innerHTML=badNick||badEmail?errorText(badNick?'Wpisz nick odbiorcy: 3–16 znaków, litery, cyfry lub podkreślenie.':'Wpisz poprawny adres e-mail.'):'';
    if(badNick||badEmail){(badNick?form.elements.nickname:form.elements.email).focus();return false;}return true;
  }
  function checkoutMarkup() {
    const guest=availability.guestCheckoutEnabled===true;
    if(!guest&&!availability.paymentsEnabled)return '<p class="cart-note">Płatności są obecnie niedostępne. Wybrana kwota doładowania pozostaje zapisana.</p><button class="button button-primary" disabled>'+icon('lock')+'Płatności niedostępne</button>';
    const nickname=checkoutDetails.nickname||player?.nickname||'';
    return `${availability.paymentTest?'<p class="cart-note"><strong>Test PayByLink</strong> · użyj wyłącznie symulacji płatności w bramce.</p>':''}<form id="checkout-customer" class="checkout-customer checkout-confirmation" data-guest-mode="${guest}" novalidate><input type="hidden" name="nickname" value="${esc(nickname)}"><input type="hidden" name="email" value="${esc(checkoutDetails.email)}"><div class="checkout-recipient-summary"><span class="checkout-recipient-label">Odbiorca doładowania</span><strong>${esc(nickname)}</strong><span class="checkout-recipient-email">${esc(checkoutDetails.email)}</span><button type="button" data-checkout-edit>Zmień dane</button></div><div id="checkout-feedback" role="status"></div><button class="button button-primary" type="submit" data-checkout-submit>Zamawiam i płacę ${icon('arrow')}</button><p class="checkout-legal">Zamówienie z obowiązkiem zapłaty. Doładowanie dostajesz od razu, dlatego potem nie zwracamy pieniędzy (<a href="/regulamin" target="_blank" rel="noopener">§ 9 regulaminu</a>).${availability.confirmationMail===true?" Potwierdzenie wyślemy na podany e-mail.":""}</p></form>`;
  }

  async function checkout(button) {
    if(busy)return;
    const form=button.closest('#checkout-customer');if(!form)return;
    const feedback=form.querySelector('#checkout-feedback'),nickField=form.elements.nickname,emailField=form.elements.email,nickname=nickField.value.trim(),email=emailField.value.trim();
    const badNick=!/^[A-Za-z0-9_]{3,16}$/.test(nickname),badEmail=email.length>254||!/^[-A-Za-z0-9.!#$%&'*+/=?^_`{|}~]+@[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?\.[A-Za-z]{2,63}$/.test(email)||email.includes('..')||email.split('@')[0].length>64;
    nickField.setAttribute('aria-invalid',String(badNick));emailField.setAttribute('aria-invalid',String(badEmail));
    if(badNick||badEmail){feedback.innerHTML=errorText(badNick?'Wpisz nick odbiorcy: 3–16 znaków, litery, cyfry lub podkreślenie.':'Wpisz poprawny adres e-mail.');(badNick?nickField:emailField).focus();return;}
    checkoutDetails.nickname=nickname;checkoutDetails.email=email;
    const consents=window.RawCraftShop.getConsents();if(!consents.documents||!consents.immediate){feedback.innerHTML=errorText('Zaakceptuj wymagane oświadczenia w sklepie.');return;}
    let quote;try{quote=window.RawCraftShop.getQuote();}catch{feedback.innerHTML=errorText('Wybierz prawidłową kwotę doładowania.');return;}
    busy=true;button.disabled=true;form.setAttribute('aria-busy','true');feedback.innerHTML='<p class="account-status account-loading" role="status">Sprawdzamy odbiorcę i przygotowujemy płatność…</p>';
    try{
      const guest=form.dataset.guestMode==='true';
      const normalizedEmail=email.slice(0,email.lastIndexOf('@'))+'@'+email.slice(email.lastIndexOf('@')+1).toLowerCase();
      const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify({nickname:nickname.toLowerCase(),email:normalizedEmail,amount:quote.amountGrosze,test:availability.paymentTest===true,consents})));
      const fingerprint=Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
      let draft=readStored('rawcraft-checkout',null);if(!draft||draft.fingerprint!==fingerprint){draft={fingerprint,requestKey:crypto.randomUUID()};saveStored('rawcraft-checkout',draft);}
      const context=guest?await api('/checkout/context'):null;
      const order=await api(guest?'/checkout/orders':'/orders',{requestKey:draft.requestKey,amountGrosze:quote.amountGrosze,consents,email:normalizedEmail,...(guest?{nickname}:{})},guest?context.csrf:csrf);
      const url=order.paymentUrl&&new URL(order.paymentUrl);
      if(url&&url.protocol==='https:'&&['secure.pbl.pl','secure.paybylink.pl'].includes(url.hostname)&&['creating','pending'].includes(order.status))location.assign(url.href);else await status(order.id);
    }catch(error){if(feedback.isConnected)feedback.innerHTML=errorText(error.message);}
    finally{busy=false;if(button.isConnected)button.disabled=false;if(form.isConnected)form.setAttribute('aria-busy','false');}
  }
  function deliveryMarkup(order,credit){
    const bonus=order.items.reduce((sum,item)=>sum+(item.bonusGrosze||0),0);
    return `<section class="account-delivery" data-order-view="${esc(order.id)}" aria-labelledby="modal-title"><div class="delivery-seal" aria-hidden="true"><span></span><svg viewBox="0 0 96 96" fill="none"><circle class="delivery-ring-track" cx="48" cy="48" r="38"/><circle class="delivery-ring" cx="48" cy="48" r="38" pathLength="1"/><path class="delivery-tick" d="m30 48 12 12 25-26" pathLength="1"/></svg></div><span class="delivery-eyebrow">DOŁADOWANIE ZAKOŃCZONE</span><h2 id="modal-title">Zakup dostarczony<br>na serwer</h2><p class="delivery-intro">Środki są już na koncie <strong>${esc(order.nickname||player?.nickname||'gracza')}</strong>.<br>Można je już wykorzystać podczas gry.</p><div class="delivery-credit"><span>Dodano do portfela gracza</span><strong>+${money(credit/100)}</strong>${bonus?`<small>W tym ${money(bonus/100)} bonusu</small>`:''}</div><div class="delivery-receipt"><span>Numer zamówienia</span><code>${esc(order.id)}</code></div>${player&&(!order.nickname||order.nickname.toLowerCase()===player.nickname.toLowerCase())?`<button type="button" class="button button-primary delivery-profile" data-account="details">Przejdź do profilu ${icon('arrow')}</button><button type="button" class="text-button delivery-history" data-account="history">Historia doładowań ${icon('arrow')}</button>`:`<a class="button button-primary delivery-profile" href="/sklep">Wróć do sklepu ${icon('arrow')}</a>`}</section>`;
  }
  const viewingOrder=id=>modal.open&&document.querySelector('[data-order-view]')?.dataset.orderView===id;
  async function status(id,automatic=false) {
    clearTimeout(orderTimer);
    if(automatic&&!viewingOrder(id))return;
    const owner=player?.uuid;
    try {
      let order;try{order=await api('/checkout/orders/'+encodeURIComponent(id));}catch(error){if(!player||![401,404].includes(error.status))throw error;order=await api('/orders/'+encodeURIComponent(id));}
      if(owner!==player?.uuid||automatic&&!viewingOrder(id))return;
      const credit = order.items.reduce((sum,item)=>sum+(item.totalCreditGrosze||0),0);
      const labels = { creating:'Przygotowujemy płatność', pending:'Oczekiwanie na płatność', verification:'Sprawdzamy status płatności', paid:'Płatność potwierdzona', fulfilled:'Zakup dostarczony na serwer', cancelled:'Zamówienie testowe zamknięte' };
      const paid = ['paid','fulfilled'].includes(order.status);
      if(order.status==='fulfilled')openModal(deliveryMarkup(order,credit));
      else openModal(`<section data-order-view="${esc(order.id)}">${dialogHeader(paid?'check':'clock', labels[order.status] || 'Status zamówienia')}<p class="account-intro">${order.status==='cancelled'?'Ten test zakończono przed uruchomieniem prawdziwych płatności. Aby doładować portfel, utwórz nowe zamówienie.':paid?'Doładowanie czeka na dodanie środków przez serwer Minecraft.':'Potwierdzenie płatności może potrwać chwilę. Nie musisz ponownie opłacać tego zamówienia.'}</p><div class="account-summary"><div><small>Kwota</small><strong>${money(order.amountGrosze/100)}</strong></div><div><small>Na portfel</small><strong>${money(credit/100)}</strong></div></div><p class="account-status">Numer zamówienia: ${esc(order.id)}</p><button class="button button-outline" data-account="order-status" data-order="${esc(order.id)}">Odśwież status ${refreshSymbol}</button>${player?'<button type="button" class="text-button history-return" data-account="history">Wróć do historii doładowań</button>':'<a class="text-button history-return" href="/sklep">Wróć do sklepu</a>'}</section>`);
      if(['creating','pending','verification','paid'].includes(order.status))orderTimer=setTimeout(()=>status(id,true),order.status==='paid'?2500:15000);
      if (paid || order.status==='cancelled') { saveStored('rawcraft-checkout',null); window.RawCraftShop.clearConsents(); await refresh(); }
    } catch (error) { if(!automatic)toast(error.message);else if(viewingOrder(id))orderTimer=setTimeout(()=>status(id,true),15000); }
  }
  let checkingSession=false;
  async function checkSession(){
    if(!player||document.hidden||checkingSession)return;
    const owner=player.uuid;checkingSession=true;
    try{await api('/auth/session');}catch(error){if(error.status===401&&player?.uuid===owner)expireSession('Twoja sesja została zakończona. Zaloguj się ponownie.');}
    finally{checkingSession=false;}
  }
  document.addEventListener('click',event=>{if(!event.target.closest('[data-checkout-edit]'))return;modal.close();document.querySelector('#shop-nickname')?.focus();});
  document.addEventListener('keydown',event=>{if(event.key==='Enter'&&event.target.closest('#shop-customer')){event.preventDefault();document.querySelector('.topup-submit')?.click();}});
  document.addEventListener('submit',async event=>{if(event.target.id!=='checkout-customer')return;event.preventDefault();await checkout(event.target.querySelector('[data-checkout-submit]'));});
  document.addEventListener('input',event=>{const form=event.target.closest('#checkout-customer,#shop-customer');if(!form)return;if(event.target.name==='nickname')checkoutDetails.nickname=event.target.value;if(event.target.name==='email')checkoutDetails.email=event.target.value;event.target.setAttribute('aria-invalid','false');const message=form.querySelector('#checkout-feedback,#shop-customer-feedback');if(message)message.innerHTML='';});
  document.addEventListener('submit', async event => {
    if (event.target.id !== 'minecraft-login') return;
    event.preventDefault(); const form = event.target, button = form.querySelector('button'), feedback = form.querySelector('#login-feedback');
    if (button.disabled) return;
    if (form.elements.code) {
      const field=form.elements.code,code=field.value.trim();
      const invalid=!/^[A-Za-z0-9]{4}-[A-Za-z0-9]{4}$/.test(code);
      field.setAttribute('aria-invalid',String(invalid));
      if(invalid){feedback.innerHTML=errorText(code?'Wpisz cały kod: 4 znaki, myślnik i 4 znaki, np. 1234-5678.':'Wklej kod otrzymany w grze po wpisaniu /strona.');field.focus();return;}
      button.disabled=true;form.setAttribute('aria-busy','true');
      feedback.innerHTML='<p class="account-status account-loading" role="status">Sprawdzamy kod i łączymy konto…</p>';
      try {
        const context=await api('/auth/context');
        const data=await api('/auth/exchange',{code},context.csrf);
        if(!form.isConnected || !modal.open)return;
        field.value='';player=data.player;csrf=data.csrf;scheduleSession(data);await refresh();render();if(data.firstConnection===true)welcome();else{open();toast('Konto Minecraft zostało połączone.');}
      } catch(error){if(feedback.isConnected){field.value='';feedback.innerHTML=errorText(error.message);}}
      finally{if(button.isConnected)button.disabled=false;if(form.isConnected)form.setAttribute('aria-busy','false');}
      return;
    }
    const field = form.elements.nickname, nickname = field.value.trim(), validationError = nicknameError(nickname);
    field.setAttribute('aria-invalid', String(!!validationError));
    if (validationError) { feedback.innerHTML = errorText(validationError); field.focus(); return; }
    button.disabled = true;
    form.setAttribute('aria-busy', 'true');
    feedback.innerHTML = '<p class="account-status account-loading" role="status">Przygotowywanie kodu…</p>';
    try {
      const data = await api('/auth/start', { nickname });
      if (!form.isConnected || !modal.open) return;
      const id = ++generation;
      openModal(`${dialogHeader('key','Potwierdź logowanie w grze')}<p class="account-intro">Wejdź na <strong>${esc(config.connectionAddress)}</strong>, zaloguj się na swoje konto w grze i wpisz tę komendę:</p><div class="login-command"><code id="login-command">${esc(data.command)}</code><button class="icon-button" data-account="copy-code" aria-label="Kopiuj komendę">${icon('copy')}</button></div><p class="account-status">Kod jest ważny 5 minut. Użyj go tylko na swoim koncie.</p><div data-login-wait class="account-status account-loading" role="status">Czekamy na potwierdzenie z Minecrafta…</div>`);
      loginTimer = setTimeout(() => poll(id, data.expiresAt), 2000);
    } catch (error) { if (feedback.isConnected) feedback.innerHTML = errorText(error.message); }
    finally { if (button.isConnected) button.disabled = false; if (form.isConnected) form.setAttribute('aria-busy', 'false'); }
  });
  document.addEventListener('paste',event=>{
    const field=event.target;
    if(field.id!=='minecraft-code'||!event.clipboardData)return;
    event.preventDefault();
    const raw=codeCharacters(field.value);
    const start=codeCharacters(field.value.slice(0,field.selectionStart??field.value.length)).length;
    const end=codeCharacters(field.value.slice(0,field.selectionEnd??field.value.length)).length;
    const inserted=codeCharacters(event.clipboardData.getData('text/plain')).slice(0,loginCodeLength-raw.length+end-start);
    setLoginCode(field,raw.slice(0,start)+inserted+raw.slice(end),start+inserted.length);
    field.dispatchEvent(new Event('input',{bubbles:true}));
  });
  document.addEventListener('beforeinput',event=>{
    const field=event.target;
    if(field.id!=='minecraft-code'||event.isComposing||field.selectionStart!==field.selectionEnd)return;
    const caret=field.selectionStart,back=event.inputType==='deleteContentBackward',forward=event.inputType==='deleteContentForward';
    if(!(back&&field.value[caret-1]==='-'||forward&&field.value[caret]==='-'))return;
    event.preventDefault();
    const raw=codeCharacters(field.value),position=codeCharacters(field.value.slice(0,caret)).length;
    const removeAt=back?position-1:position;
    setLoginCode(field,raw.slice(0,removeAt)+raw.slice(removeAt+1),removeAt);
    field.dispatchEvent(new Event('input',{bubbles:true}));
  });
  document.addEventListener('input', event => {
    const field = event.target;
    if(field.id==='minecraft-code'&&!event.isComposing)normalizeLoginCode(field);
    if (!['minecraft-nickname','minecraft-code'].includes(field.id) || field.getAttribute('aria-invalid') !== 'true') return;
    field.setAttribute('aria-invalid', 'false');
    const feedback = document.querySelector('#login-feedback');
    if (feedback) feedback.innerHTML = '';
  });
  document.addEventListener('click', async event => {
    if(menuOpen&&!event.target.closest('.account-nav'))closeMenu();
    const button = event.target.closest('[data-account]'); if (!button) return;
    try {
      if(button.dataset.account==='discord-start'){
        if(button.disabled)return;button.disabled=true;
        const feedback=document.querySelector('[data-discord-feedback]');if(feedback)feedback.innerHTML='<p class="account-status account-loading" role="status">Otwieramy logowanie Discord…</p>';
        const result=await api('/auth/discord/start',{}),url=new URL(result.url);
        if(url.origin!=='https://discord.com'||url.pathname!=='/oauth2/authorize')throw Error('Niepoprawny adres logowania Discord.');
        location.assign(url.href);return;
      }
      if (button.dataset.account === 'toggle') {toggleMenu();return;}
      if (button.dataset.account === 'rawcoins') {openRawcoins();return;}
      if (button.dataset.account === 'refresh-coins') {button.disabled=true;await refresh();if(button.isConnected)openRawcoins();return;}
      if (button.dataset.account === 'coins-filter') {
        const host=button.closest('dialog,#modal')||document,rows=host.querySelector('[data-coin-rows]');
        if(rows&&player?.rawcoins){rows.innerHTML=coinRows(player.rawcoins.history,button.dataset.filter);host.querySelectorAll('[data-account="coins-filter"]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));}
        return;
      }
      if (button.dataset.account === 'history') {openHistory();return;}
      if (button.dataset.account === 'history-more') {await loadHistory(button.closest('[data-history-host]'),button.dataset.cursor);return;}
      if (['login','details'].includes(button.dataset.account)) {closeMenu();open();}
      if (button.dataset.account === 'wallet') {closeMenu();window.RawCraftAccount.wallet();}
      if (button.dataset.account === 'refresh-menu') {
        if(button.disabled)return;
        button.disabled=true;button.setAttribute('aria-busy','true');
        button.setAttribute('aria-label','Odświeżanie danych');button.setAttribute('title','Odświeżanie danych');
        try{await refresh();}finally{button.disabled=false;button.setAttribute('aria-busy','false');button.setAttribute('aria-label','Odśwież dane');button.setAttribute('title','Odśwież dane');}
      }
      if (button.dataset.account === 'refresh') { button.disabled = true; await refresh(); if (button.isConnected) open(); }
      if (button.dataset.account === 'logout') { button.disabled = true; await api('/auth/logout', {}); player=null; csrf=''; scheduleSession({});window.RawCraftShop.clearConsents(); closeMenu();render();if(modal.open)open();else toast('Wylogowano z konta Minecraft.');button.disabled=false; }
      if (button.dataset.account === 'copy-code') { await navigator.clipboard.writeText(document.querySelector('#login-command').textContent); toast('Skopiowano komendę.'); }
      if (button.dataset.account === 'checkout') await checkout(button);
      if (button.dataset.account === 'order-status') await status(button.dataset.order);
    } catch (error) { button.disabled=false;const feedback=button.dataset.account==='discord-start'&&document.querySelector('[data-discord-feedback]');if(feedback)feedback.innerHTML=errorText(error.message);else toast(error.message); }
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&menuOpen){event.preventDefault();closeMenu(true);return;}
    const trigger=event.target.closest('[data-account="toggle"]');
    if(['ArrowDown','ArrowUp'].includes(event.key)&&(menuOpen||trigger)){
      event.preventDefault();if(!menuOpen)toggleMenu();
      const options=[...document.querySelectorAll('#account-menu button')].filter(button=>!button.disabled&&button.getClientRects().length);
      const index=options.indexOf(document.activeElement),step=event.key==='ArrowDown'?1:-1;
      options[index<0?(step===1?0:options.length-1):(index+step+options.length)%options.length]?.focus();
    }
  });
  document.addEventListener('focusin',event=>{if(menuOpen&&!event.target.closest('.account-nav'))closeMenu();});
  function checkReturn() {
    if(window.RawCraftNavigation?.pending)return;
    const params=new URLSearchParams(location.search);
    if(params.get('konto')==='logowanie'){
      params.delete('konto');history.replaceState(history.state,'',location.pathname+(params.size?'?'+params.toString():''));open();return;
    }
    const discord=params.get('discord');
    if(discord){
      params.delete('discord');history.replaceState(history.state,'',location.pathname+(params.size?'?'+params.toString():''));
      open(discord);return;
    }
    const id=params.get('zamowienie');
    if (id && /^[0-9a-f-]{36}$/.test(id)) status(id);
  }
  modal.addEventListener('close', () => { if(modal.open)return;generation++; clearTimeout(loginTimer);clearTimeout(orderTimer); });
  window.RawCraftAccount = { promotion:()=>availability.promotion||null, open, render, checkoutMarkup, reviewCustomer, refresh, order:id=>{closeMenu();return status(id);}, dismissMenu:closeMenu, socialSession:()=>player?{csrf,nickname:player.nickname}:null, spendingPosition:()=>player?{position:player.spendingPosition||null}:null, wallet: () => { if (!player) { open(); return; } window.RawCraftNavigation.navigate('/sklep',{refresh:true}); } };
  refresh().then(checkReturn);
  window.addEventListener('rawcraft:navigate',()=>closeMenu());
  window.addEventListener('rawcraft:route-ready',checkReturn);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&sessionDeadline&&Date.now()>=sessionDeadline)expireSession();else if(!document.hidden)checkSession();});
  window.addEventListener('focus',checkSession);
  window.addEventListener('pageshow',event=>{if(event.persisted){if(sessionDeadline&&Date.now()>=sessionDeadline)expireSession();else refresh();}});
  setInterval(() => { if (!document.hidden) refresh(); }, 60000);
  setInterval(checkSession,15000);
  setInterval(()=>{if(!document.hidden&&document.querySelector('.activity-panel'))refreshShop();},15000);
  window.addEventListener('rawcraft:route-ready',()=>{if(document.querySelector('.activity-panel'))refreshShop();});
})();
