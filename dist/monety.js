/* Dokładanie monet reaguje na każdą zmianę; kolejne zdarzenia nie kasują trwających lotów. */
(() => {
  const counts=[3,5,8,12,18,25],thresholds=[.1,.2,.3,.5,.8];
  const states=new Map(),motion=matchMedia('(prefers-reduced-motion: reduce)');
  const level=(value,max)=>Number.isFinite(value)&&value>0?thresholds.filter(threshold=>value>=max*threshold).length:-1;
  function stop(state){
    if(state.frame)cancelAnimationFrame(state.frame);state.frame=0;state.queue=0;
    for(const animation of state.animations.values())animation.cancel();state.animations.clear();
  }
  const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
    for(const entry of entries){const state=states.get(entry.target);if(state){state.visible=entry.isIntersecting;if(!state.visible)stop(state);}}
  }):null;
  function prune(){for(const [root,state]of states)if(!root.isConnected){stop(state);observer?.unobserve(root);states.delete(root);}}
  function sprite(index){
    const x=-(index%3)*512,y=-Math.floor(index/3)*512;
    return '<svg class="coin-layer" data-coin-level="'+index+'" viewBox="0 90 512 370" aria-hidden="true"><image href="assets/rawcraft-monety-render-v1.png" x="'+x+'" y="'+y+'" width="1536" height="1024"/></svg>';
  }
  function markup(value,max,small=false){
    const active=small?(small==='funds'?0:3):level(value,max);
    const layers=(small?[active]:[0,1,2,3,4,5]).map(index=>sprite(index).replace('class="coin-layer"','class="coin-layer'+(index===active?' is-visible':'')+'"')).join('');
    const drops=small?'':[0,1,2,3,4,5].map(index=>'<span class="coin-deposit" data-coin-deposit="'+index+'"><svg viewBox="68 222 194 159"><image href="assets/rawcraft-monety-render-v1.png" width="1536" height="1024"/></svg></span>').join('');
    return '<span class="coin-pile'+(small?' coin-pile--small':'')+'" '+(small?'':'data-coin-pile data-coin-count="'+(counts[active]||0)+'" data-coin-level="'+active+'" data-coin-value="'+value+'"')+' aria-hidden="true">'+layers+drops+'</span>';
  }
  function wake(state){
    if(!state.frame&&state.queue&&state.visible&&!document.hidden&&!motion.matches)state.frame=requestAnimationFrame(now=>tick(state,now));
  }
  function tick(state,now){
    state.frame=0;
    if(!state.root.isConnected||!state.visible||document.hidden||motion.matches){stop(state);return;}
    if(state.queue&&now-state.lastSpawn>=85){
      const slot=state.slots.find(slot=>!state.animations.has(slot));
      if(slot){
        state.lastSpawn=now;state.queue--;
        const index=state.serial++%6,x=[-49,13,45,-20,29,-34][index],landing=95-state.goal*8;
        const transform=(dx,dy,angle,scale)=>'translate('+dx+'px,'+dy+'px) rotate('+angle+'deg) scale('+scale+')';
        const animation=slot.animate([
          {opacity:0,transform:transform(x-9,-40,-24,.85)},
          {opacity:1,transform:transform(x-5,-14,-8,1),offset:.16},
          {opacity:1,transform:transform(x,landing,6,.9),offset:.8},
          {opacity:0,transform:transform(x+2,landing+3,9,.84)}
        ],{duration:560,easing:'cubic-bezier(.35,.05,.65,1)'});
        state.animations.set(slot,animation);
        animation.onfinish=()=>{if(state.animations.get(slot)===animation)state.animations.delete(slot);wake(state);};
      }
    }
    // Gdy wszystkie miejsca są zajęte, następny lot uruchomi ich zakończenie.
    if(state.queue&&state.animations.size<state.slots.length)wake(state);
  }
  function update(root,value,max){
    if(!root)return;prune();let state=states.get(root);
    if(!state){
      state={root,value:Number(root.dataset.coinValue)||0,goal:Number(root.dataset.coinLevel),animations:new Map(),frame:0,queue:0,lastSpawn:-1000,serial:0,visible:true,slots:[...root.querySelectorAll('[data-coin-deposit]')]};
      states.set(root,state);observer?.observe(root);
    }
    const previous=state.value,active=level(value,max);
    root.dataset.coinCount=String(counts[active]||0);root.dataset.coinLevel=String(active);root.dataset.coinValue=String(value||0);
    root.classList.toggle('is-invalid',active<0);
    if(state.goal!==active)root.querySelectorAll('[data-coin-level]').forEach(layer=>layer.classList.toggle('is-visible',Number(layer.dataset.coinLevel)===active));
    state.goal=active;state.value=value||0;
    if(active<0||value<previous||motion.matches||document.hidden||!state.visible||!state.slots[0]?.animate){stop(state);return;}
    if(value===previous)return; // Zdarzenie change po input nie zatrzymuje dokładania.
    state.queue=Math.min(6,state.queue+Math.min(6,Math.max(1,Math.ceil((value-previous)/2500))));wake(state);
  }
  motion.addEventListener('change',()=>{prune();if(motion.matches)for(const state of states.values())stop(state);});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)for(const state of states.values())stop(state);});
  const main=document.querySelector('#main');if(main)new MutationObserver(prune).observe(main,{childList:true});
  window.RawCraftCoins={markup,update};
})();
