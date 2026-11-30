/* Wieko rysowane na żądanie; delikatny ruch grafiki działa na warstwie CSS. */
(() => {
  'use strict';
  const main=document.querySelector('#main');if(!main)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),states=new Map(),openAngle=.18;
  function prepare(art){
    const banner=art.closest('.shop-banner'),image=art.querySelector('.treasure-image');if(!banner||!image)return;
    const shell=document.createElement('span');shell.className='chest-motion-shell';image.before(shell);shell.append(image);
    const stage=document.createElement('span');stage.className='chest-model-stage';stage.setAttribute('aria-hidden','true');
    const canvas=document.createElement('canvas');canvas.className='chest-model-canvas';stage.append(canvas);shell.append(stage);
    const reflection=document.createElement('span');reflection.className='chest-reflection-frame';reflection.setAttribute('aria-hidden','true');
    reflection.innerHTML='<span class="chest-reflection-map"><i class="chest-gold-reflection"></i></span>';shell.append(reflection);
    const flash=reflection.querySelector('i'),spots=[[44,52],[74,59],[18,57],[42,75],[71,82]];
    let loading=false,renderer=null,visible=false,frame=0,last=0,angle=0,velocity=0,target=0,hovered=false,touched=false,disposed=false,failed=false;
    let shineTimer=0,shine=null,previousSpot=-1;
    const ambientAllowed=()=>visible&&!document.hidden&&!reduced.matches&&!disposed;
    function stopShine(){clearTimeout(shineTimer);shineTimer=0;shine?.cancel();shine=null;}
    function scheduleShine(delay=2400+Math.random()*1700){
      if(!ambientAllowed()||shineTimer||shine||typeof flash.animate!=='function')return;
      shineTimer=setTimeout(()=>{
        shineTimer=0;if(!ambientAllowed())return;
        const choices=spots.filter((_,index)=>index!==previousSpot),point=choices[Math.floor(Math.random()*choices.length)];previousSpot=spots.indexOf(point);
        const size=Math.max(10,Math.min(19,reflection.clientWidth*.075));flash.style.left=point[0]+'%';flash.style.top=point[1]+'%';flash.style.width=flash.style.height=size+'px';
        const transform=scale=>`translate(-50%,-50%) rotate(12deg) scale(${scale})`;
        const active=flash.animate([{opacity:0,transform:transform(.5)},{opacity:.8,transform:transform(1),offset:.46},{opacity:.55,transform:transform(.92),offset:.62},{opacity:0,transform:transform(.65)}],{duration:2600,easing:'cubic-bezier(.4,0,.3,1)'});
        shine=active;active.finished.catch(()=>{}).finally(()=>{if(shine!==active)return;shine=null;scheduleShine();});
      },delay);
    }
    function syncAmbient(){art.classList.toggle('chest-ambient-active',ambientAllowed());if(ambientAllowed())scheduleShine(1200);else stopShine();}
    function initialize(){
      if(renderer||failed)return !!renderer;
      if(!image.complete){if(!loading){loading=true;image.decode().then(()=>{loading=false;update();paint();},()=>{failed=true;});}return false;}
      try{renderer=window.RawCraftChestRenderer?.create(canvas,image);if(!renderer)throw Error('Brak renderera');if(renderer.draw(0))art.classList.add('has-chest-model');return true;}
      catch{failed=true;art.classList.remove('has-chest-model');canvas.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext();return false;}
    }
    function paint(){if(renderer?.draw(angle)){art.classList.add('has-chest-model');art.classList.toggle('chest-art-open',angle>.0001);}}
    function tick(now){
      frame=0;if(disposed||!visible||document.hidden)return;
      const delta=last?Math.min(.08,(now-last)/1000):1/60;last=now;
      // Tłumiony zawias zachowuje prędkość także przy odwróceniu ruchu w połowie.
      const steps=Math.ceil(delta/.008),dt=delta/steps,k=target?100:125,damping=2*Math.sqrt(k);
      for(let i=0;i<steps;i++){velocity+=((target-angle)*k-velocity*damping)*dt;angle+=velocity*dt;if(angle<0){angle=0;velocity=Math.max(0,velocity);}else if(angle>openAngle){angle=openAngle;velocity=Math.min(0,velocity);}}
      if(Math.abs(target-angle)<.0004&&Math.abs(velocity)<.004){angle=target;velocity=0;last=0;paint();return;}
      paint();frame=requestAnimationFrame(tick);
    }
    function update(){
      if(disposed||!visible||document.hidden||!initialize())return;
      target=(hovered||touched||banner.contains(document.activeElement))?openAngle:0;
      banner.classList.toggle('chest-is-open',target>0);
      if(reduced.matches){if(frame)cancelAnimationFrame(frame);frame=0;last=0;angle=target;velocity=0;paint();return;}
      if(!frame&&(Math.abs(angle-target)>.0004||Math.abs(velocity)>.004)){last=0;frame=requestAnimationFrame(tick);}
    }
    function pause(){
      hovered=false;touched=false;target=0;angle=0;velocity=0;last=0;
      if(frame)cancelAnimationFrame(frame);frame=0;banner.classList.remove('chest-is-open');art.classList.remove('chest-art-open');
      art.classList.remove('chest-ambient-active');stopShine();
    }
    function setVisible(value){
      visible=value;if(!visible){pause();return;}syncAmbient();
      if(!initialize())return;paint();update();
    }
    const enter=event=>{if(event.pointerType==='mouse'){hovered=true;update();if(!shine){clearTimeout(shineTimer);shineTimer=0;scheduleShine(350);}}};
    const leave=()=>{hovered=false;update();};
    const focus=()=>queueMicrotask(update);
    const tap=event=>{if(event.pointerType==='mouse')return;touched=target===0;update();};
    banner.addEventListener('pointerenter',enter);banner.addEventListener('pointerleave',leave);
    banner.addEventListener('focusin',focus);banner.addEventListener('focusout',focus);art.addEventListener('pointerup',tap);
    const lost=()=>{if(disposed)return;failed=true;art.classList.remove('has-chest-model');pause();};canvas.addEventListener('webglcontextlost',lost);
    const resize=typeof ResizeObserver==='function'?new ResizeObserver(()=>{if(visible&&!document.hidden)paint();}):null;resize?.observe(art);
    return {setVisible,pause,resume:()=>{if(visible){syncAmbient();paint();update();}},motion:()=>{syncAmbient();update();},dispose(){disposed=true;pause();resize?.disconnect();banner.removeEventListener('pointerenter',enter);banner.removeEventListener('pointerleave',leave);banner.removeEventListener('focusin',focus);banner.removeEventListener('focusout',focus);art.removeEventListener('pointerup',tap);canvas.removeEventListener('webglcontextlost',lost);renderer?.dispose();shell.replaceWith(image);art.classList.remove('has-chest-model');}};
  }
  const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{for(const entry of entries)states.get(entry.target)?.setVisible(entry.isIntersecting);},{rootMargin:'30px'}):null;
  function refresh(){
    for(const [art,state]of states)if(!art.isConnected){observer?.unobserve(art);state.dispose();states.delete(art);}
    for(const art of main.querySelectorAll('.shop-banner .shop-illustration'))if(!states.has(art)){const state=prepare(art);if(!state)continue;states.set(art,state);if(observer)observer.observe(art);else state.setVisible(true);}
  }
  new MutationObserver(records=>{if(records.some(record=>record.target===main))refresh();}).observe(main,{childList:true});
  document.addEventListener('visibilitychange',()=>{for(const state of states.values())if(document.hidden)state.pause();else state.resume();});
  reduced.addEventListener('change',()=>{for(const state of states.values())state.motion();});
  refresh();
})();
