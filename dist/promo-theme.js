/* Klimat promocji portfela: każde wydarzenie ma własną pogodę na stronie i własny znak.
   Zima — padający śnieg, Święta — śnieg i bombki, Black Friday — spadające procenty, Cyber Monday — cyfrowy deszcz %,
   Halloween — nietoperze i iskry dyni, Wielkanoc — pisanki i płatki, Lato — ciepłe bańki światła, Nowy Rok — konfetti,
   Walentynki — serca, Majówka — biało-czerwone konfetti, Dzień Dziecka — balony, Powrót do szkoły — litery i kredki,
   Mikołajki — śnieg i prezenty.
   Lekko: jedna kanwa na stronę (pointer-events:none), druga w banerze sklepu, pauza w ukrytej karcie, bez animacji
   przy prefers-reduced-motion. Żadnych gwiazdek. */
(function(){
  'use strict';
  const THEMES={
    'zima':{kinds:['snow'],colors:['#ffffff','#e3f4ff','#c5ecff','#a9c4ff'],motion:'fall',density:1},
    'swieta':{kinds:['snow','snow','snow','bauble'],colors:['#ffffff','#e3f4ff','#ff6b6b','#5fd98b','#ffd45e'],motion:'fall',density:1},
    'black-friday':{kinds:['percent'],colors:['#ff777c','#ffbc61','#fff2d6','#ff4d6d'],motion:'fall',density:.7},
    'cyber-monday':{kinds:['percent','bit','bit'],colors:['#9cf2ff','#e0b5ff','#6fd3ff'],motion:'fall',density:.8},
    'halloween':{kinds:['bat','bat','ember'],colors:['#ffc272','#d598ff','#ff9a3c'],motion:'drift',density:.6},
    'wielkanoc':{kinds:['egg','petal','petal'],colors:['#fff094','#eeb4ff','#9ee6b8','#ffb3c7'],motion:'fall',density:.7},
    'lato':{kinds:['bubble','bubble','sun'],colors:['#ffe98b','#89e5b0','#ffd07a'],motion:'rise',density:.7},
    'nowy-rok':{kinds:['confetti'],colors:['#fff08c','#ffa94d','#ff6b9a','#9cf2ff','#89e5b0'],motion:'fall',density:1},
    'walentynki':{kinds:['heart','heart','petal'],colors:['#ff8fb1','#ff5d8f','#ffc2d4','#ff3d6e'],motion:'fall',density:.75},
    'majowka':{kinds:['confetti','petal'],colors:['#ffffff','#ff4b4b','#ffffff','#ff4b4b','#9ee6b8'],motion:'fall',density:.8},
    'dzien-dziecka':{kinds:['balloon','balloon','confetti'],colors:['#ffd36b','#7fd6ff','#ff8fb1','#89e5b0','#c9a7ff'],motion:'rise',density:.6},
    'powrot-do-szkoly':{kinds:['letter','letter','pencil'],colors:['#9cf2ff','#ffd36b','#ffffff','#ff8fb1'],motion:'fall',density:.65},
    'mikolajki':{kinds:['snow','snow','gift'],colors:['#ffffff','#e3f4ff','#ff6b6b','#ffd45e'],motion:'fall',density:.9}
  };
  const LETTERS='ABC123+=?';
  const theme=p=>{if(!p)return null;const t=(p.theme||String(p.id||'')).toLowerCase().replace(/_/g,'-');return THEMES[t]?t:null;};
  const reduce=()=>window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- Znaki wydarzeń (SVG, kolor z currentColor) ---- */
  const svg=(body,cls)=>`<svg class="promo-emblem ${cls||''}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const EMBLEMS={
    'zima':'<path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7"/><path d="M9.5 3.5L12 6l2.5-2.5M9.5 20.5L12 18l2.5 2.5M3.6 10.4l3.4-.9-.9-3.4M20.4 13.6l-3.4.9.9 3.4M3.6 13.6l3.4.9-.9 3.4M20.4 10.4l-3.4-.9.9-3.4"/>',
    'swieta':'<path d="M12 2l3.5 5h-2l3.5 5h-2l4 6H5l4-6H7l3.5-5h-2z"/><path d="M12 18v4"/><circle cx="10" cy="13" r=".8" fill="currentColor"/><circle cx="14" cy="15.5" r=".8" fill="currentColor"/>',
    'black-friday':'<circle cx="7" cy="7" r="2.6"/><circle cx="17" cy="17" r="2.6"/><path d="M19 5L5 19"/>',
    'cyber-monday':'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M7 9l2 2-2 2M11 13h4M9 20h6M12 16v4"/>',
    'halloween':'<path d="M12 6c-1-2 0-3 1.5-3.5"/><path d="M12 6c-5 0-8 3-8 7s3 7 8 7 8-3 8-7-3-7-8-7z"/><path d="M8.5 11.5l1.5 1.5M15.5 11.5L14 13M9 16.5c2 1 4 1 6 0"/>',
    'wielkanoc':'<path d="M12 3c-3.6 0-6.5 5.2-6.5 9.6A6.5 6.5 0 0 0 12 20a6.5 6.5 0 0 0 6.5-7.4C18.5 8.2 15.6 3 12 3z"/><path d="M5.8 11.5l2.2 1.5 2-1.5 2 1.5 2-1.5 2 1.5 2.2-1.5"/>',
    'lato':'<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
    'walentynki':'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    'majowka':'<path d="M5 21V3"/><path d="M5 4h14v5H5"/><path d="M5 9h14v5H5" fill="currentColor"/>',
    'dzien-dziecka':'<path d="M12 3a5.5 6.5 0 0 1 5.5 6.5C17.5 13.5 14 16 12 16s-5.5-2.5-5.5-6.5A5.5 6.5 0 0 1 12 3z"/><path d="M12 16l-1 2h2l-1-2zM12 18c0 2 1 2.5 0 4"/>',
    'powrot-do-szkoly':'<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v15H5.5A1.5 1.5 0 0 0 4 20.5zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v15h5.5a1.5 1.5 0 0 1 1.5 1.5z"/>',
    'mikolajki':'<path d="M4 18h16"/><path d="M5 18c0-6 4-11 9-11l4 5"/><circle cx="19" cy="13" r="1.6"/><path d="M4 20.5h16"/>',
    'nowy-rok':'<path d="M12 12v10"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><path d="M12 4v3M12 17v0M4 12h3M17 12h3M6.3 6.3l2.1 2.1M15.6 15.6l2.1 2.1M6.3 17.7l2.1-2.1M15.6 8.4l2.1-2.1"/>'
  };
  function emblem(p,cls){const t=theme(p);return t?svg(EMBLEMS[t],cls):'';}

  /* ---- Cząsteczki ---- */
  function drawSnow(c,s){c.lineWidth=Math.max(1,s/9);c.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3,x=Math.cos(a)*s/2,y=Math.sin(a)*s/2;c.moveTo(0,0);c.lineTo(x,y);
    const bx=Math.cos(a)*s/3.4,by=Math.sin(a)*s/3.4,b=s/7;c.moveTo(bx,by);c.lineTo(bx+Math.cos(a+.8)*b,by+Math.sin(a+.8)*b);c.moveTo(bx,by);c.lineTo(bx+Math.cos(a-.8)*b,by+Math.sin(a-.8)*b);}c.stroke();}
  function drawText(c,s,t,mono){c.font=`900 ${s}px ${mono?'ui-monospace,Consolas,monospace':'Inter,system-ui,sans-serif'}`;c.textAlign='center';c.textBaseline='middle';c.fillText(t,0,0);}
  function drawBat(c,s,phase){const f=Math.sin(phase*9)*.55+.45;c.beginPath();c.moveTo(0,s*.12);
    c.quadraticCurveTo(-s*.25,-s*.35*f,-s*.6,-s*.1*f);c.quadraticCurveTo(-s*.42,s*.02,-s*.36,s*.18);c.quadraticCurveTo(-s*.2,s*.06,0,s*.26);
    c.quadraticCurveTo(s*.2,s*.06,s*.36,s*.18);c.quadraticCurveTo(s*.42,s*.02,s*.6,-s*.1*f);c.quadraticCurveTo(s*.25,-s*.35*f,0,s*.12);c.fill();}
  function drawEgg(c,s,color){c.beginPath();c.ellipse(0,0,s*.36,s*.48,0,0,Math.PI*2);c.fill();c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=Math.max(1,s/10);
    c.beginPath();c.moveTo(-s*.34,0);for(let i=0;i<5;i++)c.lineTo(-s*.34+(i+1)*s*.136,i%2?0:-s*.09);c.stroke();}
  function drawPetal(c,s){c.beginPath();c.ellipse(0,0,s*.18,s*.38,0,0,Math.PI*2);c.fill();}
  function drawBubble(c,s){const g=c.createRadialGradient(0,0,0,0,0,s/2);g.addColorStop(0,c.fillStyle);g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.beginPath();c.arc(0,0,s/2,0,Math.PI*2);c.fill();}
  function drawConfetti(c,s,phase){c.scale(1,Math.cos(phase*6));c.fillRect(-s*.3,-s*.12,s*.6,s*.24);}
  function drawHeart(c,s){const k=s/2;c.beginPath();c.moveTo(0,k*.7);c.bezierCurveTo(-k*1.3,-k*.1,-k*.6,-k*1.1,0,-k*.35);
    c.bezierCurveTo(k*.6,-k*1.1,k*1.3,-k*.1,0,k*.7);c.fill();}
  function drawBalloon(c,s){c.beginPath();c.ellipse(0,0,s*.36,s*.46,0,0,Math.PI*2);c.fill();c.fillStyle='rgba(255,255,255,.45)';c.beginPath();c.ellipse(-s*.12,-s*.16,s*.07,s*.12,-.4,0,Math.PI*2);c.fill();
    c.strokeStyle='rgba(230,236,245,.55)';c.lineWidth=1;c.beginPath();c.moveTo(0,s*.46);c.quadraticCurveTo(s*.1,s*.8,-s*.04,s*1.1);c.stroke();}
  function drawPencil(c,s){c.fillRect(-s*.5,-s*.09,s*.8,s*.18);c.fillStyle='#f3d7a6';c.beginPath();c.moveTo(s*.3,-s*.09);c.lineTo(s*.5,0);c.lineTo(s*.3,s*.09);c.fill();
    c.fillStyle='#ff8fb1';c.fillRect(-s*.6,-s*.09,s*.1,s*.18);}
  function drawGift(c,s){c.fillRect(-s*.32,-s*.24,s*.64,s*.5);c.fillStyle='#ffd45e';c.fillRect(-s*.05,-s*.24,s*.1,s*.5);c.fillRect(-s*.32,-s*.03,s*.64,s*.08);
    c.beginPath();c.ellipse(-s*.1,-s*.3,s*.1,s*.06,.5,0,Math.PI*2);c.ellipse(s*.1,-s*.3,s*.1,s*.06,-.5,0,Math.PI*2);c.fill();}
  function drawBauble(c,s){c.beginPath();c.arc(0,0,s*.32,0,Math.PI*2);c.fill();c.fillStyle='rgba(255,255,255,.6)';c.beginPath();c.arc(-s*.1,-s*.1,s*.08,0,Math.PI*2);c.fill();}

  function spawn(field,t,anywhere){
    const cfg=THEMES[t],w=field.w,h=field.h;let kind=cfg.kinds[Math.random()*cfg.kinds.length|0];
    // Real snowfall: mostly soft flakes, now and then a big six-armed crystal.
    if(kind==='snow'&&Math.random()<.68)kind='flake';
    const big=kind==='percent'||kind==='bat'||kind==='egg'||kind==='heart'||kind==='balloon'||kind==='letter'||kind==='gift'||kind==='pencil';
    const size=kind==='flake'?2+Math.random()*3.2:kind==='snow'?15+Math.random()*12:(big?14:8)+Math.random()*(big?14:10)*(field.small?.7:1);
    const y=anywhere?Math.random()*h:cfg.motion==='rise'?h+size:-size;
    return {kind,size,x:Math.random()*w,y,color:cfg.colors[Math.random()*cfg.colors.length|0],
      vy:(cfg.motion==='rise'?-1:1)*(kind==='balloon'?14+Math.random()*12:kind==='snow'||kind==='flake'?16+Math.random()*30:kind==='bat'?6:14+Math.random()*22),
      vx:cfg.motion==='drift'?(Math.random()<.5?-1:1)*(20+Math.random()*25):(Math.random()-.5)*10,
      sway:Math.random()*Math.PI*2,spin:(Math.random()-.5)*1.4,rot:Math.random()*Math.PI*2,phase:Math.random()*10,
      alpha:kind==='flake'?.45+Math.random()*.5:kind==='percent'||kind==='bit'?.5+Math.random()*.35:.55+Math.random()*.4,text:kind==='bit'?(Math.random()<.5?'0':'1'):kind==='letter'?LETTERS[Math.random()*LETTERS.length|0]:'%'};
  }

  function createField(host,p,{fixed,count}){
    const t=theme(p);if(!t||reduce())return null;
    const canvas=document.createElement('canvas');canvas.className='promo-weather'+(fixed?' promo-weather--page':'');canvas.setAttribute('aria-hidden','true');
    host.append(canvas);
    const c=canvas.getContext('2d'),field={w:0,h:0,small:!fixed,parts:[],t,stopped:false};
    const resize=()=>{const r=fixed?{width:innerWidth,height:innerHeight}:host.getBoundingClientRect();const d=Math.min(devicePixelRatio||1,2);
      field.w=r.width;field.h=r.height;canvas.width=Math.max(1,r.width*d);canvas.height=Math.max(1,r.height*d);c.setTransform(d,0,0,d,0,0);};
    resize();
    const n=Math.round(count*THEMES[t].density*(innerWidth<700?.55:1));
    for(let i=0;i<n;i++)field.parts.push(spawn(field,t,true));
    let last=performance.now(),frame=0;
    const loop=now=>{
      if(field.stopped)return;
      frame=requestAnimationFrame(loop);
      if(document.hidden){last=now;return;}
      const dt=Math.min(.05,(now-last)/1000);last=now;
      c.clearRect(0,0,field.w,field.h);
      for(let i=0;i<field.parts.length;i++){
        const q=field.parts[i];q.phase+=dt;q.rot+=q.spin*dt;
        q.y+=q.vy*dt;q.x+=q.vx*dt+Math.sin(q.phase*1.3+q.sway)*(q.kind==='bat'?14:8)*dt;
        if(q.y>field.h+30||q.y<-40||q.x<-40||q.x>field.w+40){field.parts[i]=spawn(field,t,false);if(THEMES[t].motion==='drift'){const r=field.parts[i];r.y=Math.random()*field.h*.7;r.x=r.vx>0?-20:field.w+20;}continue;}
        c.save();c.translate(q.x,q.y);c.globalAlpha=q.alpha;c.fillStyle=c.strokeStyle=q.color;
        if(q.kind!=='bat')c.rotate(q.kind==='percent'||q.kind==='bit'||q.kind==='letter'||q.kind==='heart'?Math.sin(q.rot)*.35:q.rot);
        switch(q.kind){
          case 'snow':c.shadowColor='rgba(220,240,255,.8)';c.shadowBlur=6;drawSnow(c,q.size);break;
          case 'flake':c.fillStyle='#f4fbff';c.shadowColor='rgba(220,240,255,.9)';c.shadowBlur=4;c.beginPath();c.arc(0,0,q.size,0,Math.PI*2);c.fill();break;
          case 'percent':drawText(c,q.size,'%',false);break;
          case 'bit':drawText(c,q.size*.8,q.text,true);break;
          case 'bat':c.fillStyle='rgba(20,10,30,.85)';c.globalAlpha=.7;drawBat(c,q.size*1.4,q.phase);break;
          case 'ember':c.globalAlpha=.5+Math.sin(q.phase*5)*.3;c.beginPath();c.arc(0,0,q.size*.18,0,Math.PI*2);c.fill();break;
          case 'egg':drawEgg(c,q.size);break;
          case 'petal':drawPetal(c,q.size);break;
          case 'bubble':case 'sun':c.globalAlpha=q.alpha*.6;drawBubble(c,q.size*(q.kind==='sun'?1.6:1));break;
          case 'confetti':drawConfetti(c,q.size,q.phase);break;
          case 'bauble':drawBauble(c,q.size*.9);break;
          case 'heart':drawHeart(c,q.size);break;
          case 'balloon':c.rotate(-q.rot+Math.sin(q.phase)*.15);drawBalloon(c,q.size*1.2);break;
          case 'letter':drawText(c,q.size*.9,q.text,true);break;
          case 'pencil':drawPencil(c,q.size*1.3);break;
          case 'gift':drawGift(c,q.size);break;
        }
        c.restore();
      }
    };
    frame=requestAnimationFrame(loop);
    if(fixed)addEventListener('resize',resize);else if(window.ResizeObserver)new ResizeObserver(resize).observe(host);
    field.stop=()=>{field.stopped=true;cancelAnimationFrame(frame);removeEventListener('resize',resize);canvas.remove();};
    return field;
  }

  /* Cała strona: delikatna pogoda wydarzenia nad treścią (bez blokowania kliknięć). */
  let page=null,pageKey='';
  function applyPage(p){
    const t=theme(p),key=t?t+':'+p.until:'';
    document.documentElement.dataset.promoTheme=t||'';
    if(key===pageKey)return;pageKey=key;
    page?.stop();page=null;
    if(t)page=createField(document.body,p,{fixed:true,count:34});
  }
  /* Baner / karta: gęstsza pogoda w środku elementu. */
  function attach(host,p){
    if(!host)return;host.querySelector(':scope > .promo-weather')?.remove();
    if(host._promoField){host._promoField.stop();host._promoField=null;}
    host._promoField=createField(host,p,{fixed:false,count:22});
  }
  window.RawCraftPromoTheme={theme,emblem,attach,applyPage};
  const initial=()=>{try{applyPage(window.RawCraftAccount?.promotion?.()||null);}catch{}};
  window.addEventListener('rawcraft:promotion',e=>applyPage(e.detail&&e.detail.until>Date.now()?e.detail:null));
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initial);else initial();
  setInterval(()=>{const p=window.RawCraftAccount?.promotion?.();if(!p||p.until<=Date.now())applyPage(null);},30000);
})();
