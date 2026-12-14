import {equalSecret} from './paybylink.mjs';
import {bridgeToken} from './core-bridge.mjs';

// Posts from the Lobby itself on Aktualności: an arena season starts or ends (winner gets 50 zł), the parkour winners
// of the month. Same bearer token as the core bridge; ids always start with "lobby-", so the Lobby can never touch
// posts written in the admin panel or by RAWCRAFT Control.
const ID=/^lobby-[a-z0-9-]{3,72}$/;
const ACTOR={accountId:'rawcraft-lobby',nickname:'Lobby RawCraft'};
const today=time=>new Date(time).toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'});

export function lobbyPost(input,now){
  if(!input||input.version!==1||!ID.test(String(input.id||'')))throw Error('Niepoprawny wpis.');
  const title=String(input.title||'').trim().slice(0,160);
  if(!title)throw Error('Brak tytułu.');
  const paragraphs=(Array.isArray(input.paragraphs)?input.paragraphs:[]).map(p=>String(p).slice(0,2000)).filter(p=>p.trim()).slice(0,8);
  return{id:input.id,title,excerpt:String(input.excerpt||'').slice(0,300),category:String(input.category||'Lobby').slice(0,40),
    date:today(now),published:true,paragraphs:paragraphs.length?paragraphs:[title],
    image:'assets/ogloszenie-spolecznosc-v1.webp',imageAlt:'Lobby RawCraft',
    appearance:{accent:'gold',cover:'panorama',badge:'new',featured:false},engagement:{likes:true,comments:true}};
}

export function createLobbyNews({content,key,now=Date.now}){
  const expected=key?'Bearer '+bridgeToken(key):null;
  return async function handle(req,res){
    if(req.url!=='/api/core-bridge/lobby-news')return false;
    const reply=(status,value)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(value));};
    if(req.method!=='POST'){reply(405,{error:'Niedozwolona metoda.'});return true;}
    if(!expected||!equalSecret(req.headers.authorization,expected)||req.headers.origin){reply(401,{error:'Brak dostępu.'});return true;}
    try{
      const chunks=[];let size=0;
      for await(const chunk of req){size+=chunk.length;if(size>16384)throw Error('Za duży wpis.');chunks.push(chunk);}
      const post=lobbyPost(JSON.parse(Buffer.concat(chunks).toString('utf8')),now());
      const current=content.read('news');
      if(current.items.some(item=>item.id===post.id)){reply(200,{ok:true,existing:true});return true;}
      content.write('news',{version:current.version,items:[post,...current.items].slice(0,100)},ACTOR);
      reply(200,{ok:true});
    }catch(error){reply(400,{error:String(error.message||'Niepoprawny wpis.').slice(0,200)});}
    return true;
  };
}
