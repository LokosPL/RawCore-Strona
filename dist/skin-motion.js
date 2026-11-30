/* Ruch konczyn skina. Wspolna petla tylko dla widocznych postaci, tekstury scian w cache. */
(() => {
  const bodies=new Map(),patches=new WeakMap(),motion=matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0,pointer=null;
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  document.addEventListener('pointermove',event=>{if(event.pointerType==='mouse')pointer={x:event.clientX,y:event.clientY};},{passive:true});
  document.documentElement.addEventListener('pointerleave',()=>{pointer=null;});
  window.addEventListener('blur',()=>{pointer=null;});
  function target(canvas,state){
    if(state.drag)return {x:state.drag.turn,y:0};
    if(!pointer)return {x:0,y:0};
    const r=canvas.getBoundingClientRect();
    return {x:clamp((pointer.x-r.left-r.width*.5)/Math.max(150,r.width),-.55,.55),y:clamp((r.top+r.height*.18-pointer.y)/Math.max(250,r.height),-.25,.25)};
  }
  function patch(image,uv,shade){
    let cache=patches.get(image);if(!cache){cache=new Map();patches.set(image,cache);}
    const key=uv.join(':')+':'+shade;if(cache.has(key))return cache.get(key);
    const [u,v,w,h]=uv,surface=document.createElement('canvas');surface.width=w*4;surface.height=h*4;
    const ctx=surface.getContext('2d');ctx.imageSmoothingEnabled=false;
    ctx.drawImage(image,u,v,w,h,0,0,surface.width,surface.height);
    if(shade){ctx.globalCompositeOperation='source-atop';ctx.fillStyle=shade<0?'rgba(0,0,0,'+(-shade)+')':'rgba(255,255,255,'+shade+')';ctx.fillRect(0,0,surface.width,surface.height);}
    cache.set(key,surface);return surface;
  }
  function draw(canvas,image,model,elapsed,look={x:0,y:0}){
    if(window.RawCraftSkinRenderer?.draw(canvas,image,model,elapsed,false,look))return;
    const ctx=canvas.getContext('2d');if(!ctx)return;
    const W=canvas.width,H=canvas.height,legacy=image.height===32,t=elapsed/1000;
    const ramp=Math.min(1,t/.65),strength=ramp*ramp*(3-2*ramp),stride=Math.sin(t*3.7)*strength;
    const yaw=-.24+Math.sin(t*.7)*.045*strength,cp=Math.cos(yaw),sp=Math.sin(yaw),pitch=.14;
    const scale=Math.min(W/24,H/38),bob=Math.sin(t*7.4)*.12*strength;
    const project=([x,y,z])=>({x:W/2+(x*cp-z*sp)*scale,y:(34-y-bob)*scale-(z*cp+x*sp)*pitch*scale+H*.025,depth:x*sp+z*cp-y*pitch});
    const faces=[];
    function cube(cx,cy,w,h,d,u,v,overlay=false,mirror=false,angle=0,pivot=cy){
      const e=overlay ? .22 : 0,x0=cx-w/2-e,x1=cx+w/2+e,y0=cy-h/2-e,y1=cy+h/2+e,z0=-d/2-e,z1=d/2+e;
      const ca=Math.cos(angle),sa=Math.sin(angle),isHead=h===8;
      const hy=isHead?look.x||0:0,hp=isHead?look.y||0:0,chy=Math.cos(hy),shy=Math.sin(hy),chp=Math.cos(hp),shp=Math.sin(hp);
      const turn=([x,y,z],normal=false)=>{if(!isHead)return [x,y,z];const dy=normal?y:y-28,py=dy*chp-z*shp,pz=dy*shp+z*chp;return [x*chy-pz*shy,py+(normal?0:28),x*shy+pz*chy];};
      const rotate=([x,y,z])=>[x,pivot+(y-pivot)*ca-z*sa,(y-pivot)*sa+z*ca];
      function add(points,uv,shade,[nx,ny,nz]){
        const [rx,ry,rz]=turn([nx,ny*ca-nz*sa,ny*sa+nz*ca],true);if(rx*sp+rz*cp-ry*pitch>=-.001)return;
        const projected=points.map(point=>project(turn(rotate(point))));
        faces.push({points:projected,uv,shade,mirror,depth:projected.reduce((sum,p)=>sum+p.depth,0)/4});
      }
      add([[x0,y1,z0],[x1,y1,z0],[x1,y0,z0],[x0,y0,z0]],[u+d,v+d,w,h],0,[0,0,-1]);
      add([[x1,y1,z0],[x1,y1,z1],[x1,y0,z1],[x1,y0,z0]],[mirror?u:u+d+w,v+d,d,h],-.20,[1,0,0]);
      add([[x0,y1,z1],[x0,y1,z0],[x0,y0,z0],[x0,y0,z1]],[mirror?u+d+w:u,v+d,d,h],-.15,[-1,0,0]);
      add([[x1,y1,z1],[x0,y1,z1],[x0,y0,z1],[x1,y0,z1]],[u+2*d+w,v+d,w,h],-.23,[0,0,1]);
      add([[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]],[u+d,v,w,d],.08,[0,1,0]);
      add([[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],[u+d+w,v,w,d],-.26,[0,-1,0]);
    }
    const arm=model==='slim'?3:4;
    cube(0,28,8,8,8,0,0);cube(0,28,8,8,8,32,0,true);
    cube(0,18,8,12,4,16,16);
    cube(-(4+arm/2),18,arm,12,4,40,16,false,false,stride*.36,24);
    cube(4+arm/2,18,arm,12,4,legacy?40:32,legacy?16:48,false,legacy,-stride*.36,24);
    cube(-2,6,4,12,4,0,16,false,false,-stride*.44,12);
    cube(2,6,4,12,4,legacy?0:16,legacy?16:48,false,legacy,stride*.44,12);
    if(!legacy){
      cube(0,18,8,12,4,16,32,true);
      cube(-(4+arm/2),18,arm,12,4,40,32,true,false,stride*.36,24);
      cube(4+arm/2,18,arm,12,4,48,48,true,false,-stride*.36,24);
      cube(-2,6,4,12,4,0,32,true,false,-stride*.44,12);
      cube(2,6,4,12,4,0,48,true,false,stride*.44,12);
    }
    faces.sort((a,b)=>b.depth-a.depth);ctx.clearRect(0,0,W,H);ctx.imageSmoothingEnabled=false;
    for(const face of faces){
      const [,,w,h]=face.uv,[a,b,,d]=face.points;
      ctx.save();ctx.transform((b.x-a.x)/w,(b.y-a.y)/w,(d.x-a.x)/h,(d.y-a.y)/h,a.x,a.y);
      if(face.mirror){ctx.translate(w,0);ctx.scale(-1,1);}
      ctx.drawImage(patch(image,face.uv,face.shade),0,0,w,h);ctx.restore();
    }
  }
  function inViewport(canvas){
    const r=canvas.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth;
  }
  function drawable(canvas,state){return state.visible&&canvas.isConnected&&!canvas.closest('dialog:not([open])');}
  function prune(){for(const [canvas]of bodies)if(!canvas.isConnected){observer?.unobserve(canvas);bodies.delete(canvas);}}
  function pause(){if(frame)cancelAnimationFrame(frame);frame=0;for(const state of bodies.values()){state.lastFrame=0;state.budget=0;}}
  function wake(){
    prune();if(!frame&&!document.hidden&&!motion.matches&&[...bodies].some(([canvas,state])=>drawable(canvas,state)))frame=requestAnimationFrame(tick);
  }
  function tick(now){
    frame=0;prune();if(document.hidden||motion.matches)return;
    let active=false;
    for(const [canvas,state]of bodies){
      if(!drawable(canvas,state)){state.lastFrame=0;continue;}
      const delta=state.lastFrame?Math.max(0,Math.min(48,now-state.lastFrame)):0;state.lastFrame=now;
      state.elapsed+=delta;state.budget+=delta;
      if(state.budget>=1000/60){state.budget%=1000/60;const goal=target(canvas,state),ease=1-Math.exp(-delta/130);
        state.look.x+=(goal.x-state.look.x)*ease;state.look.y+=(goal.y-state.look.y)*ease;
        draw(canvas,state.image,state.model,state.elapsed,state.look);}
      active=true;
    }
    if(active)frame=requestAnimationFrame(tick);
  }
  const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
    for(const e of entries){const state=bodies.get(e.target);if(state){state.visible=e.isIntersecting;if(!state.visible)state.lastFrame=0;}}wake();
  },{threshold:0}):null;
  if(!observer){
    const update=()=>{for(const [canvas,state]of bodies)state.visible=inViewport(canvas);wake();};
    addEventListener('scroll',update,{passive:true});addEventListener('resize',update,{passive:true});
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else wake();});
  motion.addEventListener('change',()=>{pause();for(const [canvas,state]of bodies)if(canvas.isConnected){state.elapsed=0;draw(canvas,state.image,state.model,0);}wake();});
  function attach(canvas,image,model){
    prune();const previous=bodies.get(canvas);
    if(!previous||previous.image!==image||previous.model!==model){
      bodies.set(canvas,{image,model,elapsed:0,lastFrame:0,budget:0,visible:inViewport(canvas),look:{x:0,y:0},drag:null});
      draw(canvas,image,model,0);canvas.classList.add('is-ready');canvas.parentElement?.classList.add('has-skin');observer?.observe(canvas);
      if(!previous){
        canvas.addEventListener('pointerdown',event=>{if(event.pointerType==='mouse'||motion.matches)return;const state=bodies.get(canvas);if(!state)return;state.drag={id:event.pointerId,start:event.clientX,turn:state.look.x};canvas.setPointerCapture?.(event.pointerId);});
        canvas.addEventListener('pointermove',event=>{const state=bodies.get(canvas);if(state?.drag?.id===event.pointerId)state.drag.turn=clamp((event.clientX-state.drag.start)/90,-.55,.55);},{passive:true});
        const release=()=>{const state=bodies.get(canvas);if(state)state.drag=null;};
        canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);canvas.addEventListener('lostpointercapture',release);
      }
    }
    wake();
  }
  function drawStill(canvas,image,model){
    observer?.unobserve(canvas);bodies.delete(canvas);if(!bodies.size)pause();
    draw(canvas,image,model,0);canvas.classList.add('is-ready');canvas.parentElement?.classList.add('has-skin');
  }
  window.RawCraftSkinMotion={attach,prune,drawStill};
})();
