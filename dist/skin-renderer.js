/* Tekstury Minecraft: bryły z buforem głębi, osobna warstwa ubrania i przezroczyste tło. */
(() => {
  const surface=document.createElement('canvas');
  const gl=surface.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,depth:true});
  if(!gl)return;
  function shader(type,source){
    const value=gl.createShader(type);gl.shaderSource(value,source);gl.compileShader(value);
    if(!gl.getShaderParameter(value,gl.COMPILE_STATUS))throw Error('Renderer skina niedostępny');
    return value;
  }
  const program=gl.createProgram();
  gl.attachShader(program,shader(gl.VERTEX_SHADER,`attribute vec3 position; attribute vec2 uv; attribute float light;
    varying vec2 tex; varying float lighting;
    void main(){gl_Position=vec4(position,1.0);tex=uv;lighting=light;}`));
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`precision mediump float;
    uniform sampler2D skin; varying vec2 tex; varying float lighting;
    void main(){vec4 pixel=texture2D(skin,tex);if(pixel.a<0.1)discard;
      vec3 color=min(vec3(1.0),pow(pixel.rgb,vec3(0.88))*1.12)*lighting;
      gl_FragColor=vec4(color*pixel.a,pixel.a);}`));
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return;
  gl.useProgram(program);
  const buffer=gl.createBuffer(),textures=new WeakMap();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  for(const [name,size,offset]of [['position',3,0],['uv',2,12],['light',1,20]]){
    const location=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,size,gl.FLOAT,false,24,offset);
  }
  gl.uniform1i(gl.getUniformLocation(program,'skin'),0);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0,0,0,0);
  // Stały bufor: żadnego tworzenia tekstur ani canvasów podczas chodu.
  const vertices=new Float32Array(6*6*6*12);let used=0;
  function texture(image){
    if(textures.has(image))return textures.get(image);
    const value=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,value);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    textures.set(image,value);return value;
  }
  function draw(canvas,image,model,elapsed=0,head=false,look={x:0,y:0}){
    if(gl.isContextLost())return false;
    const ctx=canvas.getContext('2d');if(!ctx)return false;
    const W=canvas.width,H=canvas.height,t=elapsed/1000,legacy=image.height===32;
    if(surface.width!==W||surface.height!==H){surface.width=W;surface.height=H;}
    gl.viewport(0,0,W,H);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.bindTexture(gl.TEXTURE_2D,texture(image));used=0;
    const ramp=Math.min(1,t/.8),strength=ramp*ramp*(3-2*ramp),stride=Math.sin(t*3.5)*strength;
    const yaw=head?-.40:-.28+Math.sin(t*.6)*.025*strength,cp=Math.cos(yaw),sp=Math.sin(yaw),pitch=head?.26:.16;
    const scale=head?Math.min(W/14.5,H/14.5):Math.min(W/24,H/38);
    const bob=head?0:(1-Math.cos(t*7))*.065*strength;
    function project([x,y,z]){
      const horizontal=x*cp-z*sp,depth=x*sp+z*cp-y*pitch;
      const py=head?H/2-(y-28)*scale-(z*cp+x*sp)*pitch*scale:(34-y-bob)*scale-(z*cp+x*sp)*pitch*scale+H*.025;
      return [horizontal*scale*2/W,1-py*2/H,depth/(head?16:48)];
    }
    function cube(cx,cy,w,h,d,u,v,overlay=false,mirror=false,angle=0,pivot=cy){
      const e=overlay?(h===8?.5:.25):0,x0=cx-w/2-e,x1=cx+w/2+e,y0=cy-h/2-e,y1=cy+h/2+e,z0=-d/2-e,z1=d/2+e;
      const ca=Math.cos(angle),sa=Math.sin(angle),isHead=h===8;
      const hy=isHead&&!head?look.x||0:0,hp=isHead&&!head?look.y||0:0,chy=Math.cos(hy),shy=Math.sin(hy),chp=Math.cos(hp),shp=Math.sin(hp);
      const turn=([x,y,z],normal=false)=>{if(!isHead||head)return [x,y,z];const dy=normal?y:y-28,py=dy*chp-z*shp,pz=dy*shp+z*chp;return [x*chy-pz*shy,py+(normal?0:28),x*shy+pz*chy];};
      function face(points,uv,[nx,ny,nz]){
        const [rx,ry,rz]=turn([nx,ny*ca-nz*sa,ny*sa+nz*ca],true);
        const light=Math.min(1.04,.76+Math.max(0,ry)*.23+Math.max(0,-rz)*.16+Math.max(0,-rx)*.05);
        const projected=points.map(([x,y,z])=>project(turn([x,pivot+(y-pivot)*ca-z*sa,(y-pivot)*sa+z*ca])));
        // NEAREST i współrzędne na granicach texeli zachowują oryginalny wzór bez rozciągania sąsiedniej ściany.
        const [a,b,uw,vh]=uv,coords=[[a,b],[a+uw,b],[a+uw,b+vh],[a,b+vh]];
        if(mirror)for(const p of coords)p[0]=a+uw-(p[0]-a);
        for(const index of [0,1,2,0,2,3]){
          vertices.set(projected[index],used);used+=3;
          vertices[used++]=coords[index][0]/image.width;vertices[used++]=coords[index][1]/image.height;vertices[used++]=light;
        }
      }
      face([[x0,y1,z0],[x1,y1,z0],[x1,y0,z0],[x0,y0,z0]],[u+d,v+d,w,h],[0,0,-1]);
      face([[x1,y1,z0],[x1,y1,z1],[x1,y0,z1],[x1,y0,z0]],[mirror?u:u+d+w,v+d,d,h],[1,0,0]);
      face([[x0,y1,z1],[x0,y1,z0],[x0,y0,z0],[x0,y0,z1]],[mirror?u+d+w:u,v+d,d,h],[-1,0,0]);
      face([[x1,y1,z1],[x0,y1,z1],[x0,y0,z1],[x1,y0,z1]],[u+2*d+w,v+d,w,h],[0,0,1]);
      face([[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]],[u+d,v,w,d],[0,1,0]);
      face([[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],[u+d+w,v,w,d],[0,-1,0]);
    }
    function body(overlay){
      const arm=model==='slim'?3:4;
      cube(0,18,8,12,4,16,overlay?32:16,overlay);
      cube(-(4+arm/2),18,arm,12,4,40,overlay?32:16,overlay,false,stride*.30,24);
      cube(4+arm/2,18,arm,12,4,overlay?48:legacy?40:32,legacy?16:48,overlay,legacy,-stride*.30,24);
      cube(-2,6,4,12,4,0,overlay?32:16,overlay,false,-stride*.38,12);
      cube(2,6,4,12,4,overlay?0:legacy?0:16,legacy?16:48,overlay,legacy,stride*.38,12);
    }
    cube(0,28,8,8,8,0,0);if(!head)body(false);
    const baseCount=used/6;
    cube(0,28,8,8,8,32,0,true);if(!head&&!legacy)body(true);
    gl.bufferData(gl.ARRAY_BUFFER,vertices.subarray(0,used),gl.DYNAMIC_DRAW);
    gl.depthMask(true);gl.drawArrays(gl.TRIANGLES,0,baseCount);
    gl.drawArrays(gl.TRIANGLES,baseCount,used/6-baseCount);
    ctx.clearRect(0,0,W,H);ctx.imageSmoothingEnabled=true;ctx.drawImage(surface,0,0);
    return true;
  }
  window.RawCraftSkinRenderer={draw};
})();
