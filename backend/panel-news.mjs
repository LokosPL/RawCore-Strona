import {createHash,createHmac,timingSafeEqual} from 'node:crypto';

// Aktualności from RAWCRAFT Control (Zaplanuj: aktualizacja, przerwa techniczna, nowa edycja, ogłoszenie).
// Only from the VPS itself (the panel agent connects to 127.0.0.1, never through nginx) and signed with the
// CORE_API_KEY of this website: HMAC-SHA256 of "rawcraft-panel:<path>:<time>:<sha256(body)>".
const LOCAL=new Set(['127.0.0.1','::1','::ffff:127.0.0.1']);
const PATHS=new Set(['/api/panel/news','/api/panel/news/delete','/api/panel/news/list']);
const ACTOR={accountId:'rawcraft-control',nickname:'Panel RAWCRAFT'};
const today=time=>new Date(time).toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'});

export function createPanelNews({db,content,key,now=Date.now}){
  async function body(req){
    const chunks=[];let size=0;
    for await(const chunk of req){size+=chunk.length;if(size>65536)throw Object.assign(Error('Za duży wpis.'),{status:413});chunks.push(chunk);}
    return Buffer.concat(chunks);
  }
  function verify(req,path,raw){
    const time=Number(req.headers['x-rawcraft-panel-time']),sign=String(req.headers['x-rawcraft-panel-signature']||'');
    if(!key||!Number.isSafeInteger(time)||Math.abs(now()-time)>300000||!/^[0-9a-f]{64}$/.test(sign))return false;
    const digest=createHash('sha256').update(raw).digest('hex');
    const expected=createHmac('sha256',key).update(`rawcraft-panel:${path}:${time}:${digest}`).digest();
    return timingSafeEqual(expected,Buffer.from(sign,'hex'));
  }
  function upsert(input){
    const current=content.read('news');
    const id=String(input.id||'');if(!/^[a-z0-9_-]{3,80}$/.test(id))throw Object.assign(Error('Niepoprawny identyfikator.'),{status:400});
    const publishAt=Number.isSafeInteger(input.publishAt)&&input.publishAt>now()?input.publishAt:null;
    const item={id,title:String(input.title||'').slice(0,160),excerpt:String(input.excerpt||'').slice(0,300),category:String(input.category||'Ogłoszenie').slice(0,40),
      date:today(publishAt||now()),published:true,...(publishAt?{publishAt}:{}),
      paragraphs:(Array.isArray(input.paragraphs)?input.paragraphs:[]).map(p=>String(p).slice(0,10000)).filter(p=>p.trim()).slice(0,40),
      image:String(input.image||'assets/ogloszenie-spolecznosc-v1.webp'),imageAlt:String(input.imageAlt||input.category||'Ogłoszenie').slice(0,200),
      appearance:{accent:input.badge==='important'?'gold':'blue',cover:'panorama',badge:['important','new'].includes(input.badge)?input.badge:'none',featured:input.badge==='important'},
      engagement:{likes:true,comments:true}};
    if(!item.paragraphs.length)item.paragraphs=[item.title];
    const items=[item,...current.items.filter(entry=>entry.id!==id)].slice(0,100);
    return content.write('news',{version:current.version,items},ACTOR);
  }
  /** The latest posts with likes and comments, for the Aktualności page of the panel. */
  function list(){
    const items=content.read('news').items.slice(0,30);
    const count=(table,extra='')=>{
      if(!db||!items.length)return new Map();
      return new Map(db.prepare(`SELECT post_id,count(*) AS n FROM ${table} WHERE post_id IN (${items.map(()=>'?').join(',')})${extra} GROUP BY post_id`).all(...items.map(i=>i.id)).map(r=>[r.post_id,r.n]));
    };
    const likes=count('news_likes'),comments=count('news_comments'," AND status='visible'");
    return{posts:items.map(item=>({id:item.id,title:item.title,category:item.category,date:item.date,publishAt:item.publishAt||null,published:item.published!==false,
      fromPanel:item.id.includes('-')&&/^(aktualizacja|przerwa|edycja|otwarcie|info|restart|promocja)-\d+$/.test(item.id),likes:likes.get(item.id)||0,comments:comments.get(item.id)||0,image:item.image}))};
  }
  function remove(input){
    const current=content.read('news'),id=String(input.id||'');
    if(!current.items.some(entry=>entry.id===id))return current;
    return content.write('news',{version:current.version,items:current.items.filter(entry=>entry.id!==id)},ACTOR);
  }
  return async function handle(req,res){
    const path=new URL(req.url,'http://localhost').pathname;
    if(!PATHS.has(path))return false;
    const reply=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
    if(req.method!=='POST'){reply(405,{error:'Tylko POST.'});return true;}
    if(!LOCAL.has(req.socket.remoteAddress)||req.headers['x-forwarded-for']||req.headers['x-real-ip']){reply(403,{error:'Tylko z panelu na tym VPS.'});return true;}
    try{
      const raw=await body(req);
      if(!verify(req,path,raw)){reply(401,{error:'Zły podpis panelu.'});return true;}
      const input=JSON.parse(raw.toString('utf8'));
      if(path==='/api/panel/news/list'){reply(200,list());return true;}
      if(path==='/api/panel/news')upsert(input);else remove(input);
      reply(200,{ok:true});
    }catch(error){reply(error.status||400,{error:error.status?error.message:String(error.message||'Niepoprawny wpis.').slice(0,200)});}
    return true;
  };
}
