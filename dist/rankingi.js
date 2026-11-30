/* Jeden ranking: rzeczywiste wydatki portfela z Core, bez salda i wpłat PayByLink. */
(()=>{
 'use strict';
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const shapes={trophy:'<path d="M7 3h10v5c0 5-3 7-5 7S7 13 7 8zM7 5H3v3c0 3 2 4 5 4m9-7h4v3c0 3-2 4-5 4M12 15v5m-5 1h10"/>',refresh:'<path d="M20 10a8 8 0 0 0-14-4L3 9m0-5v5h5m-4 5a8 8 0 0 0 14 4l3-3m0 5v-5h-5"/>',arrow:'<path d="M4 12h16m-5-5 5 5-5 5"/>',user:'<rect x="8" y="3" width="8" height="8" rx="1"/><path d="M5 21v-8h14v8M9 14v7m6-7v7"/>',crown:'<path d="m3 6 5 4 4-7 4 7 5-4-3 14H6zM6 16h12"/>'};
 const icon=id=>'<svg class="spending-icon" viewBox="0 0 24 24" aria-hidden="true">'+shapes[id]+'</svg>';
 const money=new Intl.NumberFormat('pl-PL',{style:'currency',currency:'PLN'}),images=new Map(),observers=new Set(),entrances=new Set(),reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
 let dataCache,loadedAt=0,request,sequence=0;
 const price=score=>money.format(score/100);
 function markup(){return '<section class="spending-board spending-board--home" data-spending-board aria-label="Topka Bogaczy — podium TOP 3"><header class="spending-heading"><div class="spending-heading-copy"><span class="spending-eyebrow">PODIUM RAWCRAFT · TOP 3</span><h2>Topka Bogaczy</h2><p>Gracze, którzy wydali najwięcej środków z portfela w grze.</p></div></header><div class="spending-content" data-spending-content aria-live="polite" aria-busy="true"><div class="spending-skeleton" aria-hidden="true"><i></i><i></i><i></i></div><p class="spending-loading">Wczytujemy podium graczy.</p></div><footer class="spending-footer" data-spending-position aria-live="polite"><span class="spending-guest" data-spending-guest>Aby poznać swoją pozycję, <button type="button" class="spending-login" data-account="login">zaloguj się</button>.</span><span class="spending-own" data-spending-own hidden>Twoja pozycja: <strong data-spending-place>Sprawdzanie…</strong></span></footer></section>';}
 function loadImage(texture){
  const key=texture||'default';if(images.has(key))return images.get(key);
  const task=new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>{images.delete(key);reject(Error('Brak tekstury'));};image.src=texture?'/api/rankings/skin/'+texture+'.png':'/assets/skin-steve-v1.png';});
  if(images.size>=24)images.delete(images.keys().next().value);images.set(key,task);return task;
 }
 function portrait(row){
  const real=row.skin&&!row.hidden,source=real?row.skin.texture:'default';
  if(row.hidden)return '<span class="spending-anonymous spending-anonymous--body" aria-label="Anonimowy gracz">'+icon('user')+'</span>';
  return '<span class="spending-skin"><span class="spending-skin-placeholder" aria-hidden="true">'+icon('user')+'</span><canvas width="'+320+'" height="'+440+'" data-spending-texture="'+esc(source)+'" data-model="'+(real?row.skin.model:'classic')+'" data-portrait="'+'body'+'" role="img" aria-label="'+(real?'Skin gracza ':'Domyślny model gracza — tekstura Core niedostępna: ')+esc(row.nickname)+'"></canvas></span>';
 }
 function paint(root){
  window.RawCraftSkinMotion?.prune();
  for(const canvas of root.querySelectorAll('[data-spending-texture]')){
   const texture=canvas.dataset.spendingTexture==='default'?null:canvas.dataset.spendingTexture;
   loadImage(texture).then(image=>({image,model:canvas.dataset.model})).catch(()=>loadImage(null).then(image=>({image,model:'classic',fallback:true}))).then(({image,model,fallback})=>{
    if(!canvas.isConnected)return;const ctx=canvas.getContext('2d');if(!ctx)return;
    if(fallback)canvas.setAttribute('aria-label','Domyślny model gracza — tekstura chwilowo niedostępna');
    if(canvas.dataset.portrait==='body'&&window.RawCraftSkinMotion?.drawStill)window.RawCraftSkinMotion.drawStill(canvas,image,model);
    else if(!window.RawCraftSkinRenderer?.draw(canvas,image,model,0,canvas.dataset.portrait!=='body')){ctx.imageSmoothingEnabled=false;ctx.drawImage(image,8,8,8,8,10,10,92,92);ctx.drawImage(image,40,8,8,8,10,10,92,92);}
    canvas.parentElement.classList.add('has-spending-skin');
   }).catch(()=>{});
  }
 }
 function podium(entries){
  return '<div class="spending-podium">'+[0,1,2].map(i=>{const row=entries[i];return '<article class="spending-place spending-place--'+(i+1)+(row?'':' spending-place--empty')+'" aria-label="'+(i+1)+'. miejsce'+(row?' — '+esc(row.nickname):' — wolne')+'"><span class="spending-medal">'+(i===0?icon('crown'):'0'+(i+1))+'</span>'+(row?portrait(row)+'<span class="spending-sparkles" aria-hidden="true"><i></i><i></i><i></i></span>':'<span class="spending-empty-skin" aria-hidden="true">'+icon('user')+'</span>')+'<div class="spending-player-info"><span class="spending-place-label">'+(row?'#'+(i+1):i===0?'Pierwsze miejsce':i===1?'Drugie miejsce':'Trzecie miejsce')+'</span><h3 title="'+(row?esc(row.nickname):'To miejsce czeka')+'">'+(row?esc(row.nickname):'To miejsce czeka')+'</h3><span class="spending-amount-label">'+(row?'Wydane na serwerze':'Dołącz do rywalizacji')+'</span><strong class="spending-amount">'+(row?esc(price(row.score)):'—')+'</strong></div><span class="spending-platform" aria-hidden="true"><b>'+String(i+1).padStart(2,'0')+'</b></span></article>';}).join('')+'</div>';
 }
 function arrivalLight(el){
  if(el.classList.contains('spending-place--empty')||reducedMotion.matches||!el.isConnected)return;
  el.classList.add('spending-arrival');
  const finish=event=>{if(event.animationName!=='podium-light-pass')return;el.classList.remove('spending-arrival');el.removeEventListener('animationend',finish);};
  el.addEventListener('animationend',finish);
 }
 function reveal(root){
  if(root.dataset.revealed)return;root.dataset.revealed='true';
  const places=[...root.querySelectorAll('.spending-place')];
  if(reducedMotion.matches||!('IntersectionObserver'in window)||typeof places[0]?.animate!=='function')return;
  places.forEach(el=>el.classList.add('spending-enter-waiting'));
  let lastStart=-Infinity,remaining=places.length;
  const observer=new IntersectionObserver(entries=>{
   const visible=entries.filter(entry=>entry.isIntersecting&&entry.target.classList.contains('spending-enter-waiting')).sort((a,b)=>places.indexOf(a.target)-places.indexOf(b.target));
   for(const {target:el}of visible){
    observer.unobserve(el);remaining--;if(!el.isConnected)continue;
    const now=performance.now(),delay=Math.max(0,lastStart+450-now);lastStart=now+delay;
    const opacity=el.classList.contains('spending-place--empty')?.43:1;
    const animation=el.animate([{opacity:0,transform:'translate3d(0,30px,0) scale(.97)'},{opacity,transform:'translate3d(0,0,0) scale(1)'}],{duration:800,delay,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'});
    entrances.add(animation);animation.finished.then(()=>{entrances.delete(animation);arrivalLight(el);},()=>entrances.delete(animation));el.classList.remove('spending-enter-waiting');
   }
   if(!remaining){observer.disconnect();observers.delete(observer);}
  },{threshold:.12,rootMargin:'0px 0px -32px 0px'});
  observers.add(observer);places.forEach(el=>observer.observe(el));
 }
 function render(root,data){
  const entries=data.categories.find(c=>c.id==='wydatki')?.entries||[];updatePosition();
  const content=root.querySelector('[data-spending-content]'),signature=JSON.stringify(entries);content.setAttribute('aria-busy','false');
  if(root.dataset.signature===signature&&content.querySelector('.spending-podium'))return;root.dataset.signature=signature;
  content.innerHTML=entries.length?podium(entries):'<div class="spending-empty">'+icon('trophy')+'<h3>'+(data.status==='unavailable'?'Podium czeka na synchronizację':'Pierwsze miejsce jest do zdobycia')+'</h3><p>'+(data.status==='unavailable'?'Wyniki pojawią się po odczycie rankingu z serwera Minecraft.':'Ranking uzupełni się, gdy gracze zaczną wydawać środki z portfela w grze.')+'</p></div>';
  if(entries.length){paint(content);reveal(root);}
 }
 function boards(){const mount=document.querySelector('[data-spending-home]');if(mount&&!mount.querySelector('[data-spending-board]'))mount.innerHTML=markup();return[...document.querySelectorAll('[data-spending-board]')];}
 function updatePosition(){
  const state=window.RawCraftAccount?.spendingPosition?.();
  for(const footer of document.querySelectorAll('[data-spending-position]')){
   footer.querySelector('[data-spending-guest]').hidden=!!state;footer.querySelector('[data-spending-own]').hidden=!state;if(!state)continue;
   const p=state.position,target=footer.querySelector('[data-spending-place]');
   target.textContent=!p?'Sprawdzanie…':Date.now()-p.observedAt>300000?'Oczekiwanie na aktualizację':Number.isSafeInteger(p.place)&&p.place>0?p.place+'. miejsce':'Poza rankingiem';
  }
 }
 async function load(force=false){
  const roots=boards();if(!roots.length)return;updatePosition();
  if(!force&&dataCache&&Date.now()-loadedAt<60000){roots.forEach(r=>render(r,dataCache));return;}
  request?.abort();const controller=new AbortController();request=controller;const ticket=++sequence;
  try{const r=await fetch('/api/rankings',{signal:controller.signal,cache:'no-store'});if(!r.ok)throw Error();const data=await r.json();if(ticket!==sequence)return;dataCache=data;loadedAt=Date.now();roots.filter(r=>r.isConnected).forEach(r=>render(r,data));}
  catch(e){if(e.name==='AbortError'||ticket!==sequence)return;roots.filter(r=>r.isConnected).forEach(root=>{if(dataCache)render(root,{...dataCache,status:'stale'});else{root.querySelector('[data-spending-content]').setAttribute('aria-busy','false');root.querySelector('[data-spending-content]').innerHTML='<div class="spending-empty">'+icon('refresh')+'<h3>Nie udało się wczytać topki</h3><p>Spróbujemy ponownie automatycznie.</p></div>';}});}
  finally{if(ticket===sequence)updatePosition();}
 }
 function stopEntrances(){for(const observer of observers)observer.disconnect();observers.clear();for(const animation of entrances)animation.cancel();entrances.clear();document.querySelectorAll('.spending-enter-waiting,.spending-arrival').forEach(el=>el.classList.remove('spending-enter-waiting','spending-arrival'));}
 reducedMotion.addEventListener('change',()=>{if(reducedMotion.matches)stopEntrances();});
 window.addEventListener('rawcraft:navigate',()=>{sequence++;request?.abort();stopEntrances();});
 window.addEventListener('rawcraft:route-ready',()=>{window.RawCraftSkinMotion?.prune();load();});
 setInterval(()=>{if(!document.hidden)load(true);},60000);
 window.RawCraftRankings={updatePosition};
})();



