import '../dist/duels-data.js';
import {equalSecret} from './paybylink.mjs';
import {bridgeToken} from './core-bridge.mjs';

/**
 * Podstrona RawCraft Duels. Serwer trybu co minutę wysyła rankingi do Lobby, a Lobby tym samym kluczem co most przesyła je
 * tutaj (/api/core-bridge/modes). Ostatnie dane leżą w bazie strony, więc podstrona działa też po restarcie i gdy serwer
 * gry jest wyłączony. Z tych danych nic się nie kupuje i nic nie zależy: to tylko tablice wyników.
 */
const {about:DEFAULTS,boards:BOARDS}=globalThis.RawCraftDuels;
const MODE='duels',LIMIT=640*1024,FRESH=15*60000;
const STATES=new Set(['ALLOWED','WHITELIST','EDITION','MAINTENANCE','UNAVAILABLE']);
const ID=/^[a-z0-9_]{2,24}$/,NICK=/^[A-Za-z0-9_]{2,16}$/;
const whole=(value,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(value)&&value>=0&&value<=max;
const text=(value,max)=>{if(typeof value!=='string'||!value.trim()||value.length>max||/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069<>]/.test(value))throw Error('tekst');return value.trim();};
const need=ok=>{if(!ok)throw Error('dane');};
const list=(value,max,read)=>{need(Array.isArray(value)&&value.length<=max);return value.map(read);};
const identified=(value,max,read)=>{const seen=new Set();return list(value,max,one=>{need(one&&ID.test(one.id)&&!seen.has(one.id));seen.add(one.id);return {id:one.id,...read(one)};});};

/** Przepisuje tylko znane pola. Wszystko inne w tej wiadomości jest pomijane, a zła wartość odrzuca całość. */
export function parseDuels(input,now=Date.now()){
  need(input&&input.version===1&&input.mode===MODE&&STATES.has(input.state)&&whole(input.players,100000)&&whole(input.opensAt)&&whole(input.endsAt)&&input.data&&typeof input.data==='object');
  const data=input.data;need(data.version===1&&whole(data.edition,100000)&&data.edition>0&&whole(data.fights,100000));
  const categories=data.categories===undefined?DEFAULTS.categories:identified(data.categories,16,one=>({title:text(one.title,32),about:text(one.about,200),open:one.open!==false}));
  const maps=data.maps===undefined?DEFAULTS.maps:identified(data.maps,40,one=>({title:text(one.title,48),about:text(one.about,240),open:one.open!==false}));
  const classes=data.classes===undefined?DEFAULTS.classes:identified(data.classes,24,one=>{need(whole(one.level,1000)&&whole(one.price,1e9));return {title:text(one.title,32),about:text(one.about,200),ability:text(one.ability,40),effect:text(one.effect,120),level:one.level,price:one.price};});
  const tiers=data.tiers===undefined?DEFAULTS.tiers:identified(data.tiers,16,one=>{need(whole(one.from,100000));return {title:text(one.title,32),from:one.from};});need(tiers.length>0&&tiers[0].from===0);
  let shop=DEFAULTS.shop;if(data.shop!==undefined){need(whole(data.shop?.pass,1e6));shop={pass:data.shop.pass,ranks:identified(data.shop.ranks,8,one=>{need(whole(one.week,1e6)&&whole(one.edition,1e6)&&whole(one.passDiscount,100));return {title:text(one.title,32),week:one.week,edition:one.edition,passDiscount:one.passDiscount};})};}
  const row=one=>{need(Array.isArray(one)&&one.length===4&&typeof one[0]==='string'&&whole(one[1])&&whole(one[2])&&whole(one[3]));return NICK.test(one[0])?one.slice():null;};
  const allowed=new Set([...BOARDS.map(b=>b.id),...categories.flatMap(c=>[c.id+'_1v1',c.id+'_2v2'])]),tops={};need(data.tops&&typeof data.tops==='object');
  for(const [key,value] of Object.entries(data.tops))if(allowed.has(key))tops[key]=list(value,100,row).filter(Boolean);
  const seen=new Set(),players=list(data.players??[],300,one=>{
    need(one&&typeof one.name==='string'&&['level','wins','losses','kills','deaths','streak'].every(k=>whole(one[k]))&&Number.isInteger(one.accuracy)&&one.accuracy>=-1&&one.accuracy<=100);
    const key=one.name.toLowerCase();if(!NICK.test(one.name)||seen.has(key))return null;seen.add(key);
    const ratings={};for(const [board,value] of Object.entries(one.ratings??{}))if(allowed.has(board)){need(Array.isArray(value)&&value.length===2&&whole(value[0],100000)&&whole(value[1]));ratings[board]=[value[0],value[1]];}
    return {name:one.name,level:one.level,wins:one.wins,losses:one.losses,kills:one.kills,deaths:one.deaths,accuracy:one.accuracy,streak:one.streak,ratings,...(one.title===undefined?{}:{title:text(one.title,40)}),...(shop.ranks.some(r=>r.id===one.rank)?{rank:one.rank}:{})};
  }).filter(Boolean);
  return {label:text(input.label,80),state:input.state,online:input.players,opensAt:input.opensAt,endsAt:input.endsAt>input.opensAt?input.endsAt:0,edition:data.edition,fights:data.fights,categories,maps,classes,tiers,placements:whole(data.placements,100)?data.placements:DEFAULTS.placements,shop,tops,players,receivedAt:now};
}

export function createDuelsPage({db,key,now=Date.now,onMode=()=>{},hidden=()=>false}){
  db.exec('CREATE TABLE IF NOT EXISTS mode_pages (mode TEXT PRIMARY KEY, body TEXT NOT NULL, received_at INTEGER NOT NULL)');
  const expected=key?'Bearer '+bridgeToken(key):null;let page=null;
  try{const row=db.prepare('SELECT body,received_at FROM mode_pages WHERE mode=?').get(MODE);if(row)page=parseDuels(JSON.parse(row.body),row.received_at);}catch{page=null;}
  function accept(input){
    const at=now(),next=parseDuels(input,at);
    db.prepare('INSERT INTO mode_pages VALUES(?,?,?) ON CONFLICT(mode) DO UPDATE SET body=excluded.body,received_at=excluded.received_at').run(MODE,JSON.stringify(input),at);page=next;
  }
  const status=()=>!page?'soon':now()-page.receivedAt>FRESH?'stale':'live';
  /** To, co widać na podstronie. Profile graczy są osobno, żeby strona ważyła mało. */
  function view(){
    const time=now();if(!page)return {status:'soon',serverTime:time,updatedAt:null,state:null,online:0,fights:0,edition:0,opensAt:0,endsAt:0,...DEFAULTS,tops:{}};
    const {players,receivedAt,...shown}=page,live=status()==='live';return {status:status(),serverTime:time,updatedAt:receivedAt,...shown,online:live?page.online:0,fights:live?page.fights:0};
  }
  function player(nick){
    if(!page||!NICK.test(nick))return null;const key=nick.toLowerCase(),one=page.players.find(p=>p.name.toLowerCase()===key);if(!one)return null;
    const places={};for(const [board,rows] of Object.entries(page.tops)){const at=rows.findIndex(row=>row[0].toLowerCase()===key);if(at>=0)places[board]=at+1;}
    return {...one,places};
  }
  async function handle(req,res){
    const path=(req.url||'').split('?')[0];if(path!=='/api/core-bridge/modes'&&path!=='/api/duels'&&path!=='/api/duels/gracz')return false;
    const reply=(code,value,cache='no-store')=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':cache,'X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:JSON.stringify(value));};
    if(path==='/api/core-bridge/modes'){
      if(req.method!=='POST'){reply(405,{error:'Niedozwolona metoda.'});return true;}
      if(!expected||!equalSecret(req.headers.authorization,expected)||req.headers.origin){reply(401,{error:'Brak dostępu.'});return true;}
      try{const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>LIMIT)throw Error();chunks.push(chunk);}const input=JSON.parse(Buffer.concat(chunks).toString('utf8'));
        need(typeof input?.mode==='string');onMode(input);if(input.mode===MODE&&input.data!==undefined)accept(input);reply(200,{version:1});
      }catch{reply(400,{error:'Niepoprawne dane.'});}
      return true;
    }
    if(!['GET','HEAD'].includes(req.method)){reply(405,{error:'Niedozwolona metoda.'});return true;}
    if(hidden(MODE)){reply(404,{error:'Nie ma takiego trybu.'});return true;}
    if(path==='/api/duels'){reply(200,view(),'public, max-age=20');return true;}
    const found=player(new URL(req.url,'http://localhost').searchParams.get('nick')||'');
    if(found)reply(200,found,'public, max-age=20');else reply(404,{error:page?'Nie ma tego gracza na listach. Profil pojawi się po kilku walkach.':'Rankingi pojawią się, gdy ruszy tryb Duels.'});
    return true;
  }
  return {accept,handle,view,player,get open(){return !!page;}};
}
