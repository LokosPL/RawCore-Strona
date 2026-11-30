/* Panel ostatnich zakupów — dane pochodzą z istniejącego API strony. */
(() => {
  'use strict';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let state=null,timer,scrollFrame=0,timeTimer,entryTimer;
  const enteredRoots=new WeakSet();
  const safe=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function relativeTime(paidAt){
    const age=Math.max(0,Date.now()-paidAt),minute=60000,hour=60*minute,day=24*hour;
    if(age<minute)return 'teraz';
    if(age<hour)return Math.floor(age/minute)+' min temu';
    if(age<day)return Math.floor(age/hour)+' h temu';
    const days=Math.floor(age/day);return days===1?'1 dzień temu':days+' dni temu';
  }
  function updateTimes(){
    if(!state?.root.isConnected)return;
    state.root.querySelectorAll('time[data-recent-time]').forEach(time=>{
      const label=relativeTime(Number(time.dataset.recentTime));
      if(time.textContent!==label){time.textContent=label;const button=time.previousElementSibling;if(button)button.setAttribute('aria-label',button.dataset.recentName+', zakup '+label);}
    });
  }
  const images=new Map();
  const skinPath=value=>typeof value==='string'&&/^\/api\/shop\/skin\/[a-f0-9]{32,128}\.png$/.test(value)?value:null;
  const defaultSkin='/assets/skin-steve-v1.png';
  const neutral='<svg viewBox="8 8 8 8" aria-hidden="true" style="image-rendering:pixelated"><image href="/assets/skin-steve-v1.png" width="64" height="64"/></svg>';
  function face(order){
    const url=skinPath(order.skinUrl)||defaultSkin;
    return `<span class="recent-face-fallback" aria-hidden="true">${neutral}</span><canvas data-recent-skin="${url}" width="96" height="96" aria-hidden="true"></canvas>`;
  }
  function loadSkin(url){
    if(images.has(url))return images.get(url);
    const task=new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>image.naturalWidth===64&&[32,64].includes(image.naturalHeight)?resolve(image):reject(Error('Niepoprawna tekstura'));image.onerror=()=>reject(Error('Skin niedostępny'));image.src=url;}).catch(error=>{images.delete(url);throw error;});
    if(images.size>=16)images.delete(images.keys().next().value);images.set(url,task);return task;
  }
  function paintFaces(root){
    for(const canvas of root.querySelectorAll('canvas[data-recent-skin]')){
      if(canvas.dataset.skinReady||canvas.dataset.skinLoading)continue;
      canvas.dataset.skinLoading='true';
      loadSkin(canvas.dataset.recentSkin).catch(()=>loadSkin(defaultSkin)).then(image=>{
        if(!canvas.isConnected)return;
        if(!window.RawCraftSkinRenderer?.draw(canvas,image,'classic',0,true)){
          const ctx=canvas.getContext('2d');if(!ctx)return;ctx.clearRect(0,0,96,96);ctx.imageSmoothingEnabled=false;
          ctx.drawImage(image,8,8,8,8,8,8,80,80);ctx.drawImage(image,40,8,8,8,8,8,80,80);
        }
        canvas.dataset.skinReady='true';canvas.parentElement.classList.add('has-real-skin');
      }).catch(()=>{}).finally(()=>{delete canvas.dataset.skinLoading;});
    }
  }
  function finishHeadEntry(root){
    root.classList.remove('recent-entry-pending');
    root.querySelectorAll('.buyer-entering').forEach(item=>{
      item.classList.remove('buyer-entering');item.style.removeProperty('--buyer-enter-delay');
    });
  }
  function enterHeads(root){
    clearTimeout(entryTimer);
    if(!root.isConnected||enteredRoots.has(root))return;
    enteredRoots.add(root);
    if(reduced.matches){finishHeadEntry(root);return;}
    const panel=root.closest('.activity-panel'),strip=root.querySelector('.nova-purchase-avatars');
    const entry=panel?.getAnimations?.().find(animation=>animation.animationName==='nova-panel-enter');
    const delay=entry?Math.max(0,560-Number(entry.currentTime||0)):0;
    let index=0;
    for(const item of strip?.children||[]){
      if(item.offsetLeft+item.offsetWidth<=strip.scrollLeft||item.offsetLeft>=strip.scrollLeft+strip.clientWidth-1)continue;
      item.style.setProperty('--buyer-enter-delay',`${Math.round(delay+index++*90)}ms`);
      item.classList.add('buyer-entering');
    }
    root.classList.remove('recent-entry-pending');
  }
  function prepareHeadEntry(root){
    if(enteredRoots.has(root))return;
    if(reduced.matches){enteredRoots.add(root);finishHeadEntry(root);return;}
    root.classList.add('recent-entry-pending');
    if(root.closest('.hero')?.classList.contains('scene-ready'))enterHeads(root);
    else {clearTimeout(entryTimer);entryTimer=setTimeout(()=>enterHeads(root),2200);}
  }
  document.addEventListener('rawcraft:scene-ready',event=>{
    const root=event.target.querySelector('.recent-purchases');
    if(root===state?.root&&state.orders.length)enterHeads(root);
  });
  document.addEventListener('animationend',event=>{
    if(event.animationName!=='recent-head-arrive')return;
    const item=event.target.closest('.buyer-entering');
    if(item){item.classList.remove('buyer-entering');item.style.removeProperty('--buyer-enter-delay');}
  });
  const tooltip=document.createElement('div');
  tooltip.className='recent-buyer-tooltip';tooltip.id='recent-buyer-tooltip';tooltip.setAttribute('role','tooltip');tooltip.setAttribute('aria-hidden','true');document.body.append(tooltip);
  let tipped=null,tooltipFrame,tipKeyboard=false;
  function hideTip(){
    if(tipped)tipped.removeAttribute('aria-describedby');tipped=null;tipKeyboard=false;
    cancelAnimationFrame(tooltipFrame);tooltip.dataset.open='false';tooltip.setAttribute('aria-hidden','true');
  }
  function placeTip(){
    if(!tipped?.isConnected){hideTip();return;}
    const rect=tipped.getBoundingClientRect(),size=tooltip.getBoundingClientRect();
    if(rect.bottom<=0||rect.top>=innerHeight){hideTip();return;}
    const center=rect.left+rect.width/2,left=Math.max(10,Math.min(innerWidth-size.width-10,center-size.width/2));
    const below=rect.top-size.height-10<8;
    tooltip.style.left=left+'px';tooltip.style.top=(below?rect.bottom+10:rect.top-size.height-10)+'px';
    tooltip.style.setProperty('--tip-arrow-x',Math.max(12,Math.min(size.width-12,center-left))+'px');
    tooltip.dataset.placement=below?'below':'above';tooltipFrame=requestAnimationFrame(placeTip);
  }
  function showTip(button,keyboard=false){
    if(!state?.root.contains(button))return;
    if(tipped&&tipped!==button)tipped.removeAttribute('aria-describedby');
    tipped=button;tipKeyboard=keyboard;tooltip.textContent=button.dataset.recentName;button.setAttribute('aria-describedby',tooltip.id);
    cancelAnimationFrame(tooltipFrame);tooltip.dataset.open='true';tooltip.setAttribute('aria-hidden','false');placeTip();
  }
  function updateControls(){
    if(!state?.root.isConnected)return;
    const strip=state.root.querySelector('.nova-purchase-avatars');if(!strip)return;
    const max=Math.max(0,strip.scrollWidth-strip.clientWidth),left=strip.scrollLeft;
    const prev=state.root.querySelector('[data-recent-prev]'),next=state.root.querySelector('[data-recent-next]');
    if(prev)prev.disabled=max<=1||left<=1;if(next)next.disabled=max<=1||left>=max-1;
    state.root.style.setProperty('--recent-progress',max>1?String(Math.max(0,Math.min(1,left/max))):'1');
  }
  function scrollToOffset(left,animate=true){
    if(!state?.root.isConnected)return;
    const strip=state.root.querySelector('.nova-purchase-avatars');if(!strip)return;
    cancelAnimationFrame(scrollFrame);
    const current=state,from=strip.scrollLeft;
    current.target=Math.max(0,Math.min(left,strip.scrollWidth-strip.clientWidth));
    const distance=current.target-from;
    if(!animate||reduced.matches||Math.abs(distance)<.5){strip.scrollLeft=current.target;updateControls();return;}
    // Wlasna krzywa ma to samo tempo w Firefoxie, Chromium i WebKit.
    const duration=Math.min(1100,620+Math.abs(distance)*1.6),started=performance.now();
    const tick=now=>{
      if(state!==current||!strip.isConnected)return;
      const progress=Math.min(1,(now-started)/duration);
      const eased=progress<.5?4*progress**3:1-(-2*progress+2)**3/2;
      strip.scrollLeft=from+distance*eased;updateControls();
      if(progress<1)scrollFrame=requestAnimationFrame(tick);
      else scrollFrame=0;
    };
    scrollFrame=requestAnimationFrame(tick);
  }
  function schedule(){
    clearTimeout(timer);if(!state||state.orders.length<2||reduced.matches||document.hidden)return;
    const strip=state.root.querySelector('.nova-purchase-avatars');if(!strip||strip.scrollWidth<=strip.clientWidth+1)return;
    timer=setTimeout(()=>{
      if(state?.root.isConnected){
        const panel=state.root.closest('.activity-panel'),rect=panel?.getBoundingClientRect();
        if(rect?.bottom>0&&rect.top<innerHeight&&!panel.matches(':hover,:focus-within')){
          const max=strip.scrollWidth-strip.clientWidth,from=state.target??strip.scrollLeft;
          if(from>=max-1)state.direction=-1;else if(from<=1)state.direction=1;
          const step=strip.children[1]?strip.children[1].offsetLeft-strip.children[0].offsetLeft:61;
          scrollToOffset(from+state.direction*step);
        }
        schedule();
      }
    },6500);
  }
  function select(index){
    if(!state?.root.isConnected||!state.orders.length)return;
    state.index=index;
    state.root.querySelectorAll('[data-recent-index]').forEach((button,i)=>{button.classList.toggle('is-current',i===index);button.setAttribute('aria-pressed',String(i===index));});
    const strip=state.root.querySelector('.nova-purchase-avatars'),selected=strip?.children[index];
    if(selected){
      const left=state.target??strip.scrollLeft,right=selected.offsetLeft+selected.offsetWidth;
      if(selected.offsetLeft<left)scrollToOffset(selected.offsetLeft);
      else if(right>left+strip.clientWidth)scrollToOffset(right-strip.clientWidth);
    }
  }
  function move(direction){
    if(!state?.root.isConnected)return;
    const strip=state.root.querySelector('.nova-purchase-avatars');if(!strip)return;
    hideTip();state.direction=direction;
    const step=strip.children[1]?strip.children[1].offsetLeft-strip.children[0].offsetLeft:61;
    const visible=Math.max(1,Math.round((strip.clientWidth+8)/step));
    scrollToOffset((state.target??strip.scrollLeft)+direction*step*visible);schedule();
  }
  function render(root,orders=[]){
    if(!root)return;
    const entries=orders.filter(o=>typeof o.nickname==='string'&&Number.isSafeInteger(o.paidAt)&&o.paidAt>0&&o.paidAt<=8640000000000000).slice(0,8),key=JSON.stringify(entries);
    if(state?.root===root&&state.key===key){updateTimes();paintFaces(root);return;}
    clearTimeout(timer);clearInterval(timeTimer);cancelAnimationFrame(scrollFrame);hideTip();state={root,key,orders:entries,index:0,target:0,direction:1};
    root.innerHTML=entries.length?`<div class="nova-purchase-avatars" id="recent-purchases-list" aria-label="Ostatni kupujący">${entries.map((order,index)=>`<div class="nova-purchase-item"><button type="button" class="nova-purchase-face" data-recent-index="${index}" data-recent-name="${safe(order.nickname)}" aria-label="${safe(order.nickname)}, zakup ${relativeTime(order.paidAt)}" aria-pressed="false">${face(order)}</button><time class="nova-purchase-time" id="recent-time-${index}" data-recent-time="${order.paidAt}" datetime="${new Date(order.paidAt).toISOString()}">${relativeTime(order.paidAt)}</time></div>`).join('')}</div><div class="recent-carousel-controls" role="group" aria-label="Przewijanie ostatnich zakupów"><button type="button" data-recent-prev aria-label="Przewiń ostatnie zakupy w lewo" aria-controls="recent-purchases-list" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg></button><span class="recent-carousel-progress" aria-hidden="true"><i></i></span><button type="button" data-recent-next aria-label="Przewiń ostatnie zakupy w prawo" aria-controls="recent-purchases-list" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 6 6 6-6 6"/></svg></button></div>`:`<p class="recent-empty">Tutaj pojawią się zakupy graczy.</p>`;
    const strip=root.querySelector('.nova-purchase-avatars');
    if(strip){
      strip.addEventListener('scroll',updateControls,{passive:true});
      const manual=()=>{if(state?.root===root){cancelAnimationFrame(scrollFrame);state.target=null;clearTimeout(timer);hideTip();}};
      strip.addEventListener('pointerdown',manual,{passive:true});strip.addEventListener('wheel',()=>{manual();schedule();},{passive:true});
      strip.addEventListener('pointerup',schedule,{passive:true});strip.addEventListener('pointercancel',schedule,{passive:true});
    }
    if(entries.length){select(0);paintFaces(root);prepareHeadEntry(root);timeTimer=setInterval(updateTimes,30000);requestAnimationFrame(()=>{if(state?.root===root){updateControls();schedule();}});}
    else {clearTimeout(entryTimer);finishHeadEntry(root);}
  }
  window.RawCraftRecent={render};
  const initialRows=document.querySelector('.activity-panel .recent-purchases');if(initialRows)render(initialRows,[]);
  document.addEventListener('click',event=>{
    const next=event.target.closest('[data-recent-next]'),prev=event.target.closest('[data-recent-prev]'),face=event.target.closest('[data-recent-index]');
    if((next||prev)&&state?.root.contains(next||prev)){event.preventDefault();move(next?1:-1);return;}
    if(face&&state?.root.contains(face)){select(Number(face.dataset.recentIndex));showTip(face,event.detail===0);schedule();}else hideTip();
  });
  document.addEventListener('pointerover',event=>{const button=event.target.closest('[data-recent-index]');if(!tipKeyboard&&event.pointerType!=='touch'&&button&&state?.root.contains(button))showTip(button);});
  document.addEventListener('pointerout',event=>{if(!tipKeyboard&&event.pointerType!=='touch'&&tipped&&event.target.closest('[data-recent-index]')===tipped&&!(event.relatedTarget instanceof Node&&tipped.contains(event.relatedTarget)))hideTip();});
  document.addEventListener('pointermove',event=>{if(!tipKeyboard||event.pointerType==='touch'||!event.movementX&&!event.movementY)return;tipKeyboard=false;const button=event.target.closest('[data-recent-index]');if(button&&state?.root.contains(button))showTip(button);else hideTip();});
  document.addEventListener('focusin',event=>{const button=event.target.closest('[data-recent-index]');if(button){select(Number(button.dataset.recentIndex));showTip(button,true);}});
  document.addEventListener('focusout',event=>{if(event.target===tipped)hideTip();});
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape')hideTip();
    const button=event.target.closest('[data-recent-index]');
    if(button&&state?.root.contains(button)&&['ArrowLeft','ArrowRight'].includes(event.key)){
      event.preventDefault();const index=Math.max(0,Math.min(state.orders.length-1,Number(button.dataset.recentIndex)+(event.key==='ArrowRight'?1:-1)));
      select(index);state.root.querySelector(`[data-recent-index="${index}"]`).focus({preventScroll:true});schedule();
    }
  });
  window.addEventListener('resize',()=>{if(state?.root.isConnected){scrollToOffset(state.target??0,false);schedule();}});
  const observer=new MutationObserver(()=>{if(state&&!state.root.isConnected){clearTimeout(timer);clearTimeout(entryTimer);clearInterval(timeTimer);cancelAnimationFrame(scrollFrame);hideTip();state=null;}});observer.observe(document.querySelector('#main'),{childList:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(timer);cancelAnimationFrame(scrollFrame);if(state)state.target=null;hideTip();}else{updateTimes();schedule();}});
  reduced.addEventListener('change',()=>{cancelAnimationFrame(scrollFrame);if(state){state.target=null;if(reduced.matches){clearTimeout(entryTimer);enteredRoots.add(state.root);finishHeadEntry(state.root);}}schedule();});
})();
