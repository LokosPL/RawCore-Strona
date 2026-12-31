import {createHmac,randomBytes} from 'node:crypto';
import {equalSecret} from './paybylink.mjs';
import {validateCoreProfile,validateCoreIdentity,validateCheckoutRecipient} from './core-client.mjs';
import {createEventFeed} from './server-events.mjs';
import {createRankingFeed} from './rankings.mjs';

/**
 * Wallet promotion announced by the Lobby (/lobby promocja or RAWCRAFT Control): label, end time, gradient colours and
 * the bonus: a multiplier in percent (120 = ×1,2, 200 = ×2) or a fixed extra from a minimum top-up (grosze). Older
 * Lobbies send only a whole "multiplier" (2–10).
 */
export function parsePromotion(value,now=Date.now()){
  if(value===null||value===undefined||typeof value!=='object'||Array.isArray(value))return null;
  const {id,label,until,from,to}=value;
  const color=c=>Number.isInteger(c)&&c>=0&&c<=0xFFFFFF;
  if(typeof id!=='string'||!/^[A-Z_]{2,24}$/.test(id))return null;
  if(typeof label!=='string'||!label.trim()||label.length>32||/[\u0000-\u001f<>]/.test(label))return null;
  if(!Number.isSafeInteger(until)||until<=now||until>now+60*86400000)return null;
  if(!color(from)||!color(to))return null;
  let percent=0,flat=0,min=0;
  if(value.flat!==undefined){
    flat=value.flat;min=value.min;
    if(!Number.isSafeInteger(flat)||flat<100||flat>100000||!Number.isSafeInteger(min)||min<flat||min>1000000)return null;
  }else if(value.percent!==undefined){
    percent=value.percent;if(!Number.isInteger(percent)||percent<105||percent>1000)return null;
  }else{
    const m=value.multiplier;if(!Number.isInteger(m)||m<2||m>10)return null;percent=m*100;
  }
  return Object.freeze({id,label:label.trim(),until,from,to,percent,flat,min,multiplier:percent?percent/100:1});
}

export const bridgeToken=key=>createHmac('sha256',key).update('rawcraft/core-bridge/v1').digest('base64url');
const unavailable=()=>Object.assign(new Error('Serwer Minecraft jest chwilowo niedostępny. Spróbuj ponownie za chwilę.'),{status:503});

// Core pozostaje na localhost. Plugin odbiera ograniczone zadania przez wychodzący HTTPS.
export function createCoreBridge({key,now=Date.now,waitMs=7000,timeoutMs=11000,leaseMs=20000,maxPending=24,onDiscord=()=>{}}){
  if(typeof key!=='string'||key.length<32||/[\r\n]/.test(key))throw Error('Most wymaga istniejącego CORE_API_KEY o długości co najmniej 32 znaków.');
  const expected='Bearer '+bridgeToken(key),pending=new Map();
  const eventFeed=createEventFeed({now});
  const rankingFeed=createRankingFeed({now});
  let promotion=null;
  let instance='',lastSeen=0,ready=false,waiting=null,closed=false,features={},lastSuccessAt=null,lastFailureAt=null,failures=0,successes=0;
  const available=()=>!closed&&ready&&!!instance&&now()-lastSeen<leaseMs;
  const reply=(res,status,value)=>{if(!res.destroyed&&!res.writableEnded){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(value));}};
  function wake(){
    if(!waiting||!available())return;
    const job=[...pending.values()].find(value=>!value.issued);
    if(!job)return;
    job.issued=true;job.instance=instance;
    const poll=waiting;waiting=null;clearTimeout(poll.timer);
    reply(poll.res,200,{version:1,job:{id:job.id,path:job.path,body:job.body}});
  }
  function request(path,body,accountId,validate){
    if(!available()||pending.size>=maxPending)return Promise.reject(unavailable());
    return new Promise((resolve,reject)=>{
      const id=randomBytes(24).toString('base64url');
      const job={id,path,body,accountId,validate,resolve,reject,issued:false,timer:setTimeout(()=>{
        pending.delete(id);lastFailureAt=now();failures++;reject(unavailable());
      },timeoutMs)};
      pending.set(id,job);wake();
    });
  }
  async function handle(req,res){
    if(req.url!=='/api/core-bridge/poll')return false;
    if(req.method!=='POST'){reply(res,405,{error:'Niedozwolona metoda.'});return true;}
    if(closed||!equalSecret(req.headers.authorization,expected)){reply(res,401,{error:'Brak dostępu.'});return true;}
    if(req.headers.origin||!/^application\/json(?:;|$)/i.test(req.headers['content-type']||'')){reply(res,403,{error:'Brak dostępu.'});return true;}
    let data;
    try{
      const chunks=[];let size=0;
      for await(const chunk of req){size+=chunk.length;if(size>65536)throw Error();chunks.push(chunk);}
      data=JSON.parse(Buffer.concat(chunks).toString('utf8'));
      if(!data||data.version!==1||typeof data.instance!=='string'||!/^[A-Za-z0-9-]{16,64}$/.test(data.instance)||typeof data.ready!=='boolean')throw Error();
    }catch{reply(res,400,{error:'Niepoprawne dane.'});return true;}
    if(instance&&instance!==data.instance&&now()-lastSeen<leaseMs){reply(res,409,{error:'Most jest już połączony.'});return true;}
    if(waiting){reply(res,409,{error:'Odbiór jest już aktywny.'});return true;}
    if(instance&&instance!==data.instance){eventFeed.clear();rankingFeed.clear();}
    instance=data.instance;lastSeen=now();ready=data.ready;features={walletTopups:data.features?.walletTopups===true,testMode:data.features?.testMode===true,liveMode:data.features?.liveMode===true,ownerIdentity:data.features?.ownerIdentity===true,guestCheckout:data.features?.guestCheckout===true};
    if(data.promotion!==undefined)promotion=parsePromotion(data.promotion,now());
    if(data.discord!==undefined)try{onDiscord(data.discord);}catch{console.error('Nie zapisano zaproszenia Discord.');}
    if(data.events!==undefined)eventFeed.accept(data.events);
    if(data.rankings!==undefined)rankingFeed.accept(data.rankings);
    if(data.result!==undefined&&data.result!==null){
      const result=data.result,job=pending.get(result.id);
      if(job&&job.issued&&job.instance===instance){
        pending.delete(job.id);clearTimeout(job.timer);
        if(job.path==='/v1/wallet/recipient'&&result.status===404)job.reject(Object.assign(new Error('Nie znaleziono zarejestrowanego gracza o takim nicku. Sprawdź pisownię i upewnij się, że gracz ma konto na serwerze.'),{status:404}));
        else if(result.status===401)job.reject(Object.assign(new Error(job.path.endsWith('/exchange')?'Kod jest niepoprawny, wykorzystany lub wygasł. Pobierz nowy kod /strona.':'Sesja wymaga ponownego połączenia z Minecraftem.'),{status:401}));
        else if(result.status!==200){lastFailureAt=now();failures++;job.reject(unavailable());}
        else {try{const value=job.validate?job.validate(result.body):validateCoreProfile(result.body,job.accountId);lastSuccessAt=now();successes++;job.resolve(value);}catch(error){lastFailureAt=now();failures++;job.reject(error);}}
      }
    }
    if(!ready){reply(res,200,{version:1,job:null});return true;}
    const poll={res,timer:setTimeout(()=>{if(waiting===poll){waiting=null;reply(res,200,{version:1,job:null});}},waitMs)};
    waiting=poll;
    res.once('close',()=>{if(waiting===poll){waiting=null;clearTimeout(poll.timer);}});
    wake();return true;
  }
  function close(){
    closed=true;ready=false;promotion=null;eventFeed.clear();rankingFeed.clear();
    if(waiting){clearTimeout(waiting.timer);reply(waiting.res,503,{error:'Most został zatrzymany.'});waiting=null;}
    for(const job of pending.values()){clearTimeout(job.timer);job.reject(unavailable());}pending.clear();
  }
  const supportsTopup=test=>available()&&features.walletTopups&&typeof test==='boolean'&&(test?features.testMode:features.liveMode);
  return {get available(){return available();},get ownerIdentity(){return available()&&features.ownerIdentity;},get walletTopups(){return available()&&features.walletTopups&&(features.testMode||features.liveMode);},supportsTopup,handle,close,diagnostics:()=>({connected:available(),ready,lastSeenAt:lastSeen||null,leaseMs,pendingRequests:pending.size,lastSuccessAt,lastFailureAt,successes,failures,capabilities:{...features}}),events:()=>eventFeed.read(available()),promotion:()=>available()&&promotion&&promotion.until>now()?{...promotion}:null,rankings:()=>rankingFeed.read(available()),rankingSkinAllowed:rankingFeed.skinAllowed,
    get guestCheckout(){return available()&&features.guestCheckout&&features.walletTopups;},
    recipient:nickname=>{
      if(!available()||!features.guestCheckout||typeof nickname!=='string'||!/^[A-Za-z0-9_]{3,16}$/.test(nickname))return Promise.reject(unavailable());
      return request('/v1/wallet/recipient',{nickname},undefined,value=>validateCheckoutRecipient(value,nickname));
    },
    topup:input=>{
      if(!supportsTopup(input.test))return Promise.reject(unavailable());
      return request('/v1/wallet/topup',input,input.accountId,value=>{
        if(!value||value.orderId!==input.orderId||value.accountId!==input.accountId||value.receipt!=='rcw:'+input.orderId||value.creditedCents!==input.totalCents||value.test!==input.test||typeof value.applied!=='boolean')throw unavailable();
        return {receipt:value.receipt,applied:value.applied};
      });
    },
    exchange:(code,owner)=>request('/v1/login/exchange',{code,...owner}),
    profile:(accountId,discordId)=>request('/v1/profile',{accountId,...(discordId?{discordId}:{})},accountId),
    identity:discordId=>request('/v1/identity',{discordId},undefined,validateCoreIdentity)};
}
