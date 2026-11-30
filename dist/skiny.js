/* Rysowanie rzeczywistej tekstury Minecraft na brylach postaci, bez zewnętrznego renderera. */
(() => {
  const images=new Map();
  let guest,defaultImage;
  function loadDefault(){
    if(!defaultImage)defaultImage=new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>{defaultImage=null;reject(Error('Tekstura domyślna niedostępna'));};image.src='/assets/skin-steve-v1.png';});
    return defaultImage;
  }
  function guestTexture(){
    if(guest)return guest;
    guest=document.createElement('canvas');guest.width=guest.height=64;
    const ctx=guest.getContext('2d'),fill=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
    const shade=(color,delta)=>'#'+color.slice(1).match(/../g).map(v=>Math.max(0,Math.min(255,parseInt(v,16)+delta)).toString(16).padStart(2,'0')).join('');
    function box(u,v,w,h,d,color){
      const faces=[[u+d,v+d,w,h,0],[u,v+d,d,h,-13],[u+d+w,v+d,d,h,-22],[u+2*d+w,v+d,w,h,-8],[u+d,v,w,d,12],[u+d+w,v,w,d,-24]];
      for(const [x,y,width,height,light]of faces){fill(x,y,width,height,shade(color,light));for(let i=0;i<6;i++){const xx=x+(i*3+u)%width,yy=y+(i*5+v)%height;fill(xx,yy,1,1,shade(color,light+(i%2?6:-5)));}}
    }
    box(0,0,8,8,8,'#536371');box(16,16,8,12,4,'#425663');
    box(40,16,4,12,4,'#455965');box(32,48,4,12,4,'#455965');
    box(0,16,4,12,4,'#30414d');box(16,48,4,12,4,'#30414d');
    box(32,0,8,8,8,'#344653');ctx.clearRect(41,9,6,6);
    fill(8,8,8,8,'#273843');
    for(const [u,v]of [[44,20],[36,52]]){fill(u,v+8,4,1,'#c8b170');fill(u,v+9,4,3,'#6b7c85');}
    for(const [u,v]of [[4,20],[20,52]]){fill(u,v+9,4,3,'#202d36');fill(u,v+10,4,1,'#829299');}
    fill(20,20,8,1,'#82939b');fill(20,30,8,2,'#2b3d49');
    const question=['01110','10001','00010','00100','00000','00100'];
    for(const [x,y]of [[9,9],[21,22]])question.forEach((row,yy)=>[...row].forEach((pixel,xx)=>{if(pixel==='1')fill(x+xx,y+yy,1,1,'#ffe4a2');}));
    return guest;
  }
  function guestMarkup(mode='body'){
    const head=mode==='head';
    return '<span class="skin-stage skin-guest '+(head?'skin-guest-head':'skin-home')+'"><span class="skin-placeholder" aria-hidden="true">?</span><canvas data-skin="'+(head?'guest-head':'guest')+'" width="'+(head?96:320)+'" height="'+(head?96:440)+'" role="img" aria-label="'+(head?'Minecraftowa główka ze znakiem zapytania — konto niezalogowane':'Animowana postać gościa — konto niezalogowane')+'"></canvas></span>';
  }
  function paintGuest(root=document){
    window.RawCraftSkinMotion?.prune();
    for(const canvas of root.querySelectorAll('canvas[data-skin="guest"],canvas[data-skin="guest-head"]'))if(canvas.isConnected)draw(canvas,guestTexture(),'classic');
  }
  function load(texture){
    if(images.has(texture))return images.get(texture);
    const task=new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>{images.delete(texture);reject(Error('Skin niedostępny'));};image.src='/api/me/skin?texture='+encodeURIComponent(texture);});
    if(images.size>=12)images.delete(images.keys().next().value);images.set(texture,task);return task;
  }
  function draw(canvas,image,model='classic'){
    const ctx=canvas.getContext('2d');if(!ctx)return;
    const W=canvas.width,H=canvas.height,head=['head','guest-head'].includes(canvas.dataset.skin),legacy=image.height===32;
    if(!head&&window.RawCraftSkinMotion){window.RawCraftSkinMotion.attach(canvas,image,model);return;}
    ctx.clearRect(0,0,W,H);ctx.imageSmoothingEnabled=false;
    if(head){
      if(window.RawCraftSkinRenderer?.draw(canvas,image,model,0,true)){
        canvas.classList.add('is-ready');canvas.parentElement?.classList.add('has-skin');return;
      }
      // Małe avatary pokazują twarz od przodu: bez wystających bocznych ścian bryły.
      const size=Math.floor(Math.min(W,H)*.84),x=Math.floor((W-size)/2),y=Math.floor((H-size)/2);
      ctx.drawImage(image,8,8,8,8,x,y,size,size);
      ctx.drawImage(image,40,8,8,8,x,y,size,size);
      // Delikatne światło dla bardzo ciemnych skórek; wzór i przezroczystość pozostają te same.
      const pixels=ctx.getImageData(0,0,W,H);let luminance=0,count=0;
      for(let i=0;i<pixels.data.length;i+=4)if(pixels.data[i+3]>32){luminance+=pixels.data[i]*.2126+pixels.data[i+1]*.7152+pixels.data[i+2]*.0722;count++;}
      if(count&&luminance/count<42){
        for(let i=0;i<pixels.data.length;i+=4)if(pixels.data[i+3])for(let channel=0;channel<3;channel++)pixels.data[i+channel]=Math.round(7+248*Math.pow(pixels.data[i+channel]/255,.78));
        ctx.putImageData(pixels,0,0);
      }
      canvas.classList.add('is-ready');canvas.parentElement?.classList.add('has-skin');return;
    }
    const yaw=-.24,cp=Math.cos(yaw),sp=Math.sin(yaw),pitch=.14;
    const scale=head?Math.min(W/11,H/11):Math.min(W/22,H/37),top=head?32:34;
    const project=([x,y,z])=>({x:W/2+(x*cp-z*sp)*scale,y:(top-y)*scale-z*cp*pitch*scale-x*sp*pitch*scale+(head?H*.09:H*.025),depth:x*sp+z*cp-y*pitch});
    const faces=[];
    function cube(cx,cy,w,h,d,u,v,overlay=false,mirror=false){
      const e=overlay ? .22 : 0,x0=cx-w/2-e,x1=cx+w/2+e,y0=cy-h/2-e,y1=cy+h/2+e,z0=-d/2-e,z1=d/2+e;
      const add=(points,uv,shade)=>{faces.push({points:points.map(project),uv,shade,mirror,depth:points.reduce((sum,p)=>sum+project(p).depth,0)/4});};
      add([[x0,y1,z0],[x1,y1,z0],[x1,y0,z0],[x0,y0,z0]],[u+d,v+d,w,h],0);
      add([[x1,y1,z0],[x1,y1,z1],[x1,y0,z1],[x1,y0,z0]],[mirror?u:u+d+w,v+d,d,h],-.23);
      add([[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]],[u+d,v,w,d],.08);
    }
    cube(0,28,8,8,8,0,0);cube(0,28,8,8,8,32,0,true);
    if(!head){
      const arm=model==='slim'?3:4;
      cube(0,18,8,12,4,16,16);cube(-(4+arm/2),18,arm,12,4,40,16);
      cube(4+arm/2,18,arm,12,4,legacy?40:32,legacy?16:48,false,legacy);
      cube(-2,6,4,12,4,0,16);cube(2,6,4,12,4,legacy?0:16,legacy?16:48,false,legacy);
      if(!legacy){cube(0,18,8,12,4,16,32,true);cube(-(4+arm/2),18,arm,12,4,40,32,true);cube(4+arm/2,18,arm,12,4,48,48,true);cube(-2,6,4,12,4,0,32,true);cube(2,6,4,12,4,0,48,true);}
    }
    faces.sort((a,b)=>b.depth-a.depth);
    for(const face of faces){
      const [u,v,w,h]=face.uv,patch=document.createElement('canvas');patch.width=w*4;patch.height=h*4;
      const pctx=patch.getContext('2d');pctx.imageSmoothingEnabled=false;pctx.drawImage(image,u,v,w,h,0,0,patch.width,patch.height);
      if(face.shade){pctx.globalCompositeOperation='source-atop';pctx.fillStyle=face.shade<0?'rgba(0,0,0,'+(-face.shade)+')':'rgba(255,255,255,'+face.shade+')';pctx.fillRect(0,0,patch.width,patch.height);}
      const [a,b,,d]=face.points;
      ctx.save();ctx.transform((b.x-a.x)/w,(b.y-a.y)/w,(d.x-a.x)/h,(d.y-a.y)/h,a.x,a.y);
      if(face.mirror){ctx.translate(w,0);ctx.scale(-1,1);}
      ctx.drawImage(patch,0,0,w,h);ctx.restore();
    }
    canvas.classList.add('is-ready');canvas.parentElement?.classList.add('has-skin');
  }
  async function paint(root=document,skin){
    window.RawCraftSkinMotion?.prune();
    const texture=skin&&/^[a-f0-9]{32,128}$/.test(skin.texture)?skin.texture:'default';
    const nodes=[...root.querySelectorAll('canvas[data-skin="head"],canvas[data-skin="body"]')];
    nodes.forEach(canvas=>{canvas.dataset.texture=texture;canvas.dataset.playerLabel??=canvas.getAttribute('aria-label')||'Skin Minecraft';});
    function apply(image,fallback){
      for(const canvas of nodes)if(canvas.isConnected&&canvas.dataset.texture===texture){
        canvas.parentElement?.classList.toggle('skin-is-default',fallback);
        canvas.parentElement?.classList.remove('skin-unavailable');
        canvas.setAttribute('aria-label',fallback?'Domyślna postać Minecraft — oczekiwanie na skin z serwera':canvas.dataset.playerLabel);
        draw(canvas,image,fallback?'classic':skin.model);
      }
    }
    try{apply(await(texture==='default'?loadDefault():load(texture)),texture==='default');}
    catch{try{apply(await loadDefault(),true);}catch{for(const canvas of nodes)if(canvas.isConnected&&canvas.dataset.texture===texture)canvas.parentElement?.classList.add('skin-unavailable');}}
  }
  window.RawCraftSkins={paint,paintGuest,guestMarkup};
  paintGuest();
})();
