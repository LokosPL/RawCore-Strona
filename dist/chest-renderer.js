/* Oryginalna grafika: ta sama tekstura i kolory, ruch wyłącznie wieka. */
(() => {
  'use strict';
  function create(canvas,image){
    if(!image?.complete||!image.naturalWidth)return null;
    const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'});if(!gl)return null;
    const resources=[];
    function shader(type,source){const s=gl.createShader(type);resources.push(['shader',s]);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('Grafika skrzyni jest niedostępna.');return s;}
    const program=gl.createProgram();resources.push(['program',program]);
    gl.attachShader(program,shader(gl.VERTEX_SHADER,`
      attribute vec3 point;attribute vec2 texcoord;
      uniform float opening;uniform mediump float layer;uniform vec2 fit;
      varying vec2 uv;
      void main(){uv=texcoord;vec2 screen;float depth=0.;
        if(layer<.5||layer>1.5&&layer<2.5)screen=texcoord;
        else{vec3 p=point;if(layer<1.5){float c=cos(opening),s=sin(opening),front=1.-p.z;p=vec3(p.x,p.y*c+front*s,1.-front*c+p.y*s);}
          screen=vec2(.09+.71*p.x+.17*p.z,.39+.09*p.x-.06*p.z-.3*p.y);depth=-.1*p.x+.2*p.z-.15*p.y;}
        gl_Position=vec4(vec2(screen.x*2.-1.,1.-screen.y*2.)*fit,depth,1.);
      }`));
    gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`
      precision mediump float;uniform sampler2D artwork;uniform float layer;varying vec2 uv;
      float seam(float x){if(x<.09)return .39;if(x<.8)return .39+(x-.09)*.09/.71;return .48-(x-.8)*.06/.2;}
      void main(){
        if(layer>2.5){vec3 color=mix(vec3(.105,.058,.022),vec3(.25,.135,.038),uv.y*.45);gl_FragColor=vec4(color,1.);return;}
        if(layer<.5&&uv.y<seam(uv.x))discard;
        if(layer>.5&&layer<1.5&&uv.y>seam(uv.x))discard;
        vec4 pixel=texture2D(artwork,uv);if(pixel.a<.004)discard;gl_FragColor=vec4(pixel.rgb*pixel.a,pixel.a);
      }`));
    gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Nie można pokazać grafiki skrzyni.');gl.useProgram(program);
    const vertices=[];
    function vertex(p,uv){vertices.push(...p,...uv);}
    function triangle(a,b,c){for(const v of [a,b,c])vertex(v.p,v.uv);}
    function quad(values){triangle(values[0],values[1],values[2]);triangle(values[0],values[2],values[3]);}
    quad([[0,0],[1,0],[1,1],[0,1]].map(uv=>({p:[0,0,0],uv})));
    const originalCount=vertices.length/5;
    quad([[0,-.012,0],[1,-.012,0],[1,-.012,1],[0,-.012,1]].map(p=>({p,uv:[p[0],p[2]]})));
    const interiorStart=originalCount,interiorCount=vertices.length/5-interiorStart,lidStart=vertices.length/5;
    // Rzut zamkniętego wieka pokrywa oryginał punkt w punkt. Głębokość służy tylko do uchylenia.
    function surface(u,v){
      let z=0;
      if(u>.8)z=Math.max(0,Math.min(1,(u-.8)/.17));
      else{
        let closest=Infinity,best=0;
        for(let i=0;i<=40;i++){
          const d=i/40,x=(u-.09-.17*d)/.71,y=(.39+.09*x-.06*d-v)/.3,top=.42+.32*Math.sin(Math.PI*d);
          if(y<=top){z=d;closest=0;break;}
          if(y-top<closest){closest=y-top;best=d;}
        }
        if(closest>0)z=best;
      }
      const x=(u-.09-.17*z)/.71,y=(.39+.09*x-.06*z-v)/.3;
      return {p:[x,y,z],uv:[u,v]};
    }
    const columns=64,rows=36;
    for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
      const u=x/columns,v=y*.52/rows,du=1/columns,dv=.52/rows;
      quad([surface(u,v),surface(u+du,v),surface(u+du,v+dv),surface(u,v+dv)]);
    }
    const lidCount=vertices.length/5-lidStart;
    const buffer=gl.createBuffer();resources.push(['buffer',buffer]);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
    for(const [name,size,offset]of [['point',3,0],['texcoord',2,12]]){const location=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,size,gl.FLOAT,false,20,offset);}
    const sample=document.createElement('canvas');sample.width=sample.height=1024;const context=sample.getContext('2d');context.imageSmoothingQuality='high';context.drawImage(image,0,0,1024,1024);
    const texture=gl.createTexture();resources.push(['texture',texture]);gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sample);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.generateMipmap(gl.TEXTURE_2D);
    gl.uniform1i(gl.getUniformLocation(program,'artwork'),0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
    const angleLocation=gl.getUniformLocation(program,'opening'),layerLocation=gl.getUniformLocation(program,'layer'),fitLocation=gl.getUniformLocation(program,'fit');let disposed=false;
    function draw(angle){
      if(disposed||gl.isContextLost())return false;
      const width=canvas.clientWidth,height=canvas.clientHeight;if(!width||!height)return false;
      const dpr=Math.min(2,devicePixelRatio||1),w=Math.round(width*dpr),h=Math.round(height*dpr);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform2f(fitLocation,Math.min(w,h)/w,Math.min(w,h)/h);gl.uniform1f(angleLocation,angle);gl.disable(gl.DEPTH_TEST);
      if(angle<.0001){gl.uniform1f(layerLocation,2);gl.drawArrays(gl.TRIANGLES,0,originalCount);}
      else{
        gl.uniform1f(layerLocation,3);gl.drawArrays(gl.TRIANGLES,interiorStart,interiorCount);
        gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.uniform1f(layerLocation,1);gl.drawArrays(gl.TRIANGLES,lidStart,lidCount);
        gl.disable(gl.DEPTH_TEST);gl.uniform1f(layerLocation,0);gl.drawArrays(gl.TRIANGLES,0,originalCount);
      }
      return true;
    }
    function dispose(){if(disposed)return;disposed=true;for(const [type,value]of resources){if(type==='program')gl.deleteProgram(value);else if(type==='shader')gl.deleteShader(value);else if(type==='buffer')gl.deleteBuffer(value);else gl.deleteTexture(value);}gl.getExtension('WEBGL_lose_context')?.loseContext();}
    return {draw,dispose};
  }
  window.RawCraftChestRenderer={create};
})();
