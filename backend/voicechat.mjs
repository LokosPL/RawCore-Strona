import '../dist/voicechat-data.js';

// Spis plikow moda Simple Voice Chat dla strony /voicechat. Modrinth pytamy najwyzej raz na 3 godziny, w tle, i nigdy nie
// kazemy na niego dlugo czekac: do pierwszej odpowiedzi i po bledzie strona dostaje spis z dist/voicechat-data.js.
const mod=globalThis.RawCraftVoiceMod;
const API='https://api.modrinth.com/v2/project/simple-voice-chat';
const LOADERS=mod.loaders.map(l=>l.id),FRESH=3*3600000,RETRY=10*60000,WAIT=2500,LIMIT=24*1024*1024;

const parts=text=>(/(\d+)\.(\d+)\.(\d+)/.exec(String(text).replace(/^[a-z]+-(?:1\.21(?:\.\d+)?-)?/,''))||[]).slice(1).map(Number);
const newer=(a,b)=>{const x=parts(a.number),y=parts(b.number);for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]-y[i];return a.date-b.date;};
/** Najnowszy skonczony plik dla kazdej pary wersja gry i silnik; wersje probne (alpha, pre, rc, snapshot) pomijamy. */
export function chooseMods(list){
  const best=new Map();
  for(const entry of Array.isArray(list)?list:[]){
    const number=String(entry?.version_number||''),date=Date.parse(entry?.date_published);
    if(!['release','beta'].includes(entry?.version_type)||(entry.status??'listed')!=='listed'||/alpha|pre|rc|snapshot/i.test(number)||parts(number).length!==3||!Number.isFinite(date))continue;
    const source=(entry.files||[]).find(f=>f?.primary)||entry.files?.[0];
    let url;try{url=new URL(source?.url);}catch{continue;}
    if(url.protocol!=='https:'||url.hostname!=='cdn.modrinth.com'||url.username||url.port||!/^\/data\/9eGKb6K1\/versions\/[A-Za-z0-9]{8}\/[A-Za-z0-9._%+-]+\.jar$/.test(url.pathname)||!Number.isSafeInteger(source.size)||source.size<=0)continue;
    for(const loader of LOADERS)if((entry.loaders||[]).includes(loader))for(const game of entry.game_versions||[]){
      if(!mod.supported(game))continue;
      const key=loader+' '+game,found={number,date,loader,game,url:url.href,size:source.size,version:parts(number).join('.')};
      if(!best.has(key)||newer(found,best.get(key))>0)best.set(key,found);
    }
  }
  const files=new Map();
  for(const item of best.values()){
    if(!files.has(item.loader+item.url))files.set(item.loader+item.url,{loader:item.loader,version:item.version,games:[],url:item.url,size:item.size});
    files.get(item.loader+item.url).games.push(item.game);
  }
  const chosen=[...files.values()];for(const item of chosen)item.games.sort(mod.newestFirst);
  return {games:[...new Set(chosen.flatMap(item=>item.games))].sort(mod.newestFirst),files:chosen};
}
/** Swiezy spis ma pierwszenstwo, a czego w nim zabraknie, bierzemy ze spisu na stale. */
export function mergeMods(live){
  const games=[...new Set([...live.games,...mod.games])].sort(mod.newestFirst),files=live.files.map(item=>({...item,games:[...item.games]}));
  for(const old of mod.files){
    const missing=old.games.filter(game=>!mod.find(live.files,game,old.loader));
    if(missing.length)files.push({...old,games:missing});
  }
  return {games,files};
}
export function createVoiceDownloads({fetch=globalThis.fetch,now=Date.now,wait=WAIT}={}){
  let list={games:mod.games,files:mod.files},checkedAt=0,nextAt=0,running=null;
  async function json(url){
    const response=await fetch(url,{headers:{Accept:'application/json','User-Agent':'LokosPL/RawCore-Strona (www.rawcraft.pl)'},redirect:'error',signal:AbortSignal.timeout(20000)});
    if(!response.ok)throw Error('HTTP '+response.status);
    const text=await response.text();if(text.length>LIMIT)throw Error('Za duza odpowiedz');
    return JSON.parse(text);
  }
  async function refresh(){
    try{
      const project=await json(API),games=(project.game_versions||[]).filter(mod.supported);
      if(!games.length)throw Error('Brak wersji');
      const live=chooseMods(await json(API+'/version?'+new URLSearchParams({loaders:JSON.stringify(LOADERS),game_versions:JSON.stringify(games),include_changelog:'false'})));
      if(!live.files.length)throw Error('Brak plikow');
      list=mergeMods(live);checkedAt=now();nextAt=checkedAt+FRESH;
    }catch{nextAt=now()+RETRY;}
    finally{running=null;}
  }
  async function read(){
    if(now()>=nextAt){
      running??=refresh();
      // Tylko pierwszy odwiedzajacy chwile czeka; pozniej stary spis idzie od razu, a nowy dociaga sie w tle.
      if(!checkedAt){let timer;await Promise.race([running,new Promise(resolve=>{timer=setTimeout(resolve,wait);})]);clearTimeout(timer);}
    }
    return {checkedAt:checkedAt||null,...list};
  }
  async function handle(req,res){
    if(new URL(req.url,'http://localhost').pathname!=='/api/voicechat')return false;
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'}).end();return true;}
    const body=JSON.stringify(await read());
    res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'public, max-age=600','X-Content-Type-Options':'nosniff'});
    res.end(req.method==='HEAD'?undefined:body);return true;
  }
  return {read,handle,current:()=>list};
}
