(() => {
 'use strict';
 const bell=document.querySelector('[data-notifications-open]');if(!bell)return;
 const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const paths={bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M9 21h6"/>',news:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 11h8m-8 4h5"/>',comment:'<path d="M4 4h16v12H9l-5 4zM8 8h8m-8 4h5"/>',delivery:'<path d="m4 7 8-4 8 4v11l-8 4-8-4zM4 7l8 4 8-4m-8 4v11m-4-7 3 3 5-5"/>',event:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 11h18m-14 4h3m4 0h3"/>',trash:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',check:'<path d="m5 12 4 4L19 6"/>',arrow:'<path d="M4 12h16m-5-5 5 5-5 5"/>'};
 const svg=type=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+(paths[type]||paths.bell)+'</svg>';
 const session=()=>window.RawCraftAccount?.socialSession(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let owner=null,items=[],loaded=false,failed=false,inflight=null,version=0,mutating=false;
 const panel=()=>document.querySelector('#modal[open] .notifications-view');
 const date=value=>new Intl.DateTimeFormat('pl-PL',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Warsaw'}).format(value);
 function badge(unread=0){bell.hidden=!owner;bell.setAttribute('aria-label','Powiadomienia'+(unread?' — nieprzeczytane: '+unread:''));bell.classList.toggle('has-unread',unread>0);const count=bell.querySelector('[data-notifications-count]');count.hidden=unread===0;count.textContent=String(unread);}
 async function api(path,data,token){
  const r=await fetch('/api/me/notifications'+path,{method:data===undefined?'GET':'POST',credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(10000),headers:{Accept:'application/json',...(data===undefined?{}:{'Content-Type':'application/json','X-CSRF-Token':token})},body:data===undefined?undefined:JSON.stringify(data)});
  const value=await r.json();if(!r.ok)throw Object.assign(Error(value.error||'Nie udało się pobrać powiadomień.'),{status:r.status});return value;
 }
 function markup(){
  const unread=items.some(i=>!i.read),read=items.some(i=>i.read);
  return '<header class="notifications-heading"><span class="notifications-symbol">'+svg('bell')+'</span><div><span class="account-profile-eyebrow">TWOJE KONTO</span><h2 id="modal-title">Powiadomienia</h2></div></header><div class="notifications-toolbar"><span>Ostatnie 30 dni</span><div class="notifications-tools"><button type="button" data-notifications-read-all '+(!unread?'disabled':'')+'>'+svg('check')+'Oznacz jako przeczytane</button><button type="button" data-notifications-delete-read '+(!read?'disabled':'')+'>'+svg('trash')+'Usuń przeczytane</button></div></div><div data-notifications-feedback role="status"></div>'+
   (!loaded&&!failed?'<p class="notifications-loading" role="status">Pobieramy powiadomienia…</p>':failed?'<div class="notifications-empty">'+svg('bell')+'<h3>Nie udało się pobrać powiadomień</h3><button type="button" class="button button-outline" data-notifications-retry>Spróbuj ponownie</button></div>':!items.length?'<div class="notifications-empty">'+svg('bell')+'<h3>Jesteś na bieżąco</h3><p>Tutaj zobaczysz nowe ogłoszenia, rozpoczęte wydarzenia, komentarze i dostarczone doładowania.</p></div>':'<ol class="notifications-list">'+items.map(i=>'<li class="notification-item '+(!i.read?'is-unread':'')+'"><button type="button" data-notification="'+escape(i.id)+'"><span class="notification-icon">'+svg(i.type)+'</span><span class="notification-copy"><strong>'+escape(i.title)+'</strong><span>'+escape(i.text)+'</span>'+(i.type==='delivery'?'<b>+'+escape(new Intl.NumberFormat('pl-PL',{style:'currency',currency:'PLN'}).format(i.amountGrosze/100))+'</b>':'')+'<time datetime="'+new Date(i.createdAt).toISOString()+'">'+escape(date(i.createdAt))+'</time></span><span class="notification-arrow">'+svg('arrow')+'</span>'+(!i.read?'<i class="notification-dot" aria-label="Nieprzeczytane"></i>':'')+'</button><button type="button" class="notification-delete" data-notification-delete="'+escape(i.id)+'" aria-label="Usuń powiadomienie: '+escape(i.title)+'" title="Usuń powiadomienie">'+svg('trash')+'</button></li>').join('')+'</ol>');
 }
 function render(){const host=panel();if(!host)return;const focus=document.activeElement,attrs=['data-notification','data-notification-delete','data-notifications-read-all','data-notifications-delete-read'],attr=host.contains(focus)?attrs.find(a=>focus.hasAttribute(a)):null,id=attr?focus.getAttribute(attr):null;const scroll=host.querySelector('.notifications-list')?.scrollTop||0;host.innerHTML=markup();const list=host.querySelector('.notifications-list');if(list)list.scrollTop=scroll;if(attr)[...host.querySelectorAll('['+attr+']')].find(b=>b.getAttribute(attr)===id&&!b.disabled)?.focus({preventScroll:true});}
 function reset(){version++;owner=null;inflight=null;items=[];loaded=false;failed=false;mutating=false;badge();if(panel())document.querySelector('#modal').close();}
 async function refresh(){
  const s=session();if(!s){reset();return;}if(owner!==s.csrf){reset();owner=s.csrf;badge();}
  if(inflight)return inflight;const ticket=version,token=owner;
  const task=(async()=>{try{const data=await api('',undefined,token);if(ticket!==version||session()?.csrf!==token)return;const changed=!loaded||failed||JSON.stringify(items)!==JSON.stringify(data.items);items=data.items;loaded=true;failed=false;badge(data.unread);if(!mutating&&changed)render();}catch(e){if(ticket!==version||session()?.csrf!==token)return;if(e.status===401){reset();return;}failed=!loaded;if(!mutating)render();}finally{if(inflight===task)inflight=null;}})();inflight=task;return task;
 }
 async function open(){if(!session()){window.RawCraftAccount?.open();return;}window.RawCraftAccount.dismissMenu();openModal('<section class="notifications-view">'+markup()+'</section>');await refresh();}
 async function mark(ids){const token=owner;if(!ids.length)return;version++;await api('/read',{ids},token);if(session()?.csrf!==token||owner!==token)return;for(const i of items)if(ids.includes(i.id))i.read=true;badge(items.filter(i=>!i.read).length);}
 async function remove(ids){
  if(!ids.length)return;const token=owner;version++;const result=await api('/delete',{ids},token);if(session()?.csrf!==token||owner!==token)return;
  const nodes=[...(panel()?.querySelectorAll('[data-notification]')||[])].filter(b=>ids.includes(b.dataset.notification)).map(b=>b.closest('li'));
  if(!reduced.matches)await Promise.all(nodes.map(el=>{el.style.overflow='hidden';return el.animate([{height:el.getBoundingClientRect().height+'px',opacity:1,marginBottom:'0px'},{height:'0px',opacity:0,marginBottom:'-9px'}],{duration:240,easing:'cubic-bezier(.2,.7,.2,1)',fill:'forwards'}).finished.catch(()=>{});}));
  if(session()?.csrf!==token||owner!==token)return;items=items.filter(i=>!ids.includes(i.id));badge(result.unread);render();
  panel()?.querySelector('[data-notifications-feedback]')?.replaceChildren(document.createTextNode(ids.length===1?'Usunięto powiadomienie.':'Usunięto przeczytane powiadomienia.'));
 }
 document.addEventListener('click',async event=>{
  const button=event.target.closest('[data-notifications-open],[data-notifications-read-all],[data-notifications-delete-read],[data-notifications-retry],[data-notification],[data-notification-delete]');if(!button)return;
  if(button.hasAttribute('data-notifications-open')){open();return;}
  if(button.hasAttribute('data-notifications-retry')){failed=false;render();refresh();return;}
  if(button.disabled||mutating)return;button.disabled=true;mutating=true;const token=owner;
  try{
   if(button.hasAttribute('data-notification-delete')){await remove([button.dataset.notificationDelete]);return;}
   if(button.hasAttribute('data-notifications-delete-read')){await remove(items.filter(i=>i.read).map(i=>i.id));return;}
   if(button.hasAttribute('data-notifications-read-all')){await mark(items.filter(i=>!i.read).map(i=>i.id));if(owner===token){render();panel()?.querySelector('[data-notifications-feedback]')?.replaceChildren(document.createTextNode('Wszystkie widoczne powiadomienia oznaczono jako przeczytane.'));}return;}
   const item=items.find(i=>i.id===button.dataset.notification);if(!item)return;await mark([item.id]);if(session()?.csrf!==token)return;
   if(item.type==='delivery')await window.RawCraftAccount.order(item.orderId);
   else if(item.type==='event')await window.RawCraftEvents?.open(item.eventId);
   else{document.querySelector('#modal').close();await window.RawCraftNavigation.navigate('/aktualnosci?post='+encodeURIComponent(item.postId));if(item.type==='comment')window.dispatchEvent(new CustomEvent('rawcraft:show-comments',{detail:{postId:item.postId,commentId:item.commentId}}));}
  }catch(e){if(owner===token&&panel()){const feedback=panel().querySelector('[data-notifications-feedback]');if(feedback)feedback.textContent=e.message;}}
  finally{if(owner===token)mutating=false;if(button.isConnected)button.disabled=false;}
 });
 window.addEventListener('rawcraft:account-change',()=>{if(!session()){reset();return;}if(owner!==session().csrf||!loaded)refresh();});
 window.addEventListener('rawcraft:route-ready',()=>{if(session())refresh();});
 window.addEventListener('rawcraft:notifications-change',()=>refresh());
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&session())refresh();});
 setInterval(()=>{if(!document.hidden&&session())refresh();},15000);if(session())refresh();
})();
