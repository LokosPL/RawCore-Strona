/**
 * Wszystkie tryby sieci. Lobby co kilka sekund wysyła tym samym mostem stan każdego widocznego trybu i listę tych, które gracze mają widzieć.
 * Nowy tryb z RAWCRAFT Control pojawia się więc tutaj sam, a ukryty albo usunięty znika. Strona niczego o dostępie nie ustala: tylko pokazuje.
 */
const ACCESS=new Set(['PUBLICZNY','PRZYGOTOWANIA','BETA','PRZERWA','ZAMKNIETY','URUCHAMIANIE','RESTART','NIEDOSTEPNY']);
// Lobby sprzed wspólnego systemu dostępu wysyła tylko stare stany.
const OLD={ALLOWED:'PUBLICZNY',WHITELIST:'ZAMKNIETY',EDITION:'PRZYGOTOWANIA',MAINTENANCE:'PRZERWA',UNAVAILABLE:'NIEDOSTEPNY'};
const ID=/^[a-z0-9][a-z0-9_-]{0,31}$/,MOST=40,FRESH=12*60000;
const whole=value=>value===undefined||value===null?0:value;
const need=ok=>{if(!ok)throw Error('dane');};
const number=(value,max=Number.MAX_SAFE_INTEGER)=>{value=whole(value);need(Number.isSafeInteger(value)&&value>=0&&value<=max);return value;};
const text=(value,max,empty=false)=>{value=typeof value==='string'?value.trim():'';need((empty||value)&&value.length<=max&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069<>]/.test(value));return value;};

export function parseMode(input){
  need(input&&input.version===1&&ID.test(input.mode));
  const access=input.access??OLD[input.state];need(ACCESS.has(access));
  return {id:input.mode,label:text(input.label,80),description:text(input.description??'',240,true),access,players:number(input.players,100000),edition:number(input.edition,100000),
    startedAt:number(input.startedAt),opensAt:number(input.opensAt),endsAt:number(input.endsAt),breakUntil:number(input.breakUntil)};
}
/** Rankingi trybu: ten sam kształt dla każdego, {lists:[{id,title,about,rows:[[nick,wynik]]}]}. Duels ma własną, dłuższą podstronę. */
export function parseLists(data){
  if(!data||!Array.isArray(data.lists))return null;need(data.version===1&&data.lists.length<=24);const seen=new Set();
  return data.lists.map(one=>{need(one&&ID.test(one.id)&&!seen.has(one.id)&&Array.isArray(one.rows)&&one.rows.length<=100);seen.add(one.id);
    return {id:one.id,title:text(one.title,48),about:text(one.about??'',160,true),rows:one.rows.map(row=>{need(Array.isArray(row)&&row.length===2);return [text(row[0],40),text(row[1],40)];})};});
}

export function createModesPage({db,now=Date.now}){
  db.exec('CREATE TABLE IF NOT EXISTS network_modes (id TEXT PRIMARY KEY, body TEXT NOT NULL, lists TEXT, received_at INTEGER NOT NULL)');
  db.exec('CREATE TABLE IF NOT EXISTS network_modes_list (one INTEGER PRIMARY KEY CHECK(one=1), ids TEXT NOT NULL, received_at INTEGER NOT NULL)');
  const modes=new Map();let ids=null,listAt=0;
  for(const row of db.prepare('SELECT id,body,lists,received_at AS at FROM network_modes').all())try{modes.set(row.id,{mode:JSON.parse(row.body),lists:row.lists?JSON.parse(row.lists):null,at:row.at});}catch{/* zepsuty wpis zastąpi następna wiadomość */}
  try{const row=db.prepare('SELECT ids,received_at AS at FROM network_modes_list WHERE one=1').get();if(row){ids=JSON.parse(row.ids);listAt=row.at;}}catch{ids=null;}
  const save=db.prepare('INSERT INTO network_modes(id,body,lists,received_at) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body,lists=excluded.lists,received_at=excluded.received_at');
  const saveList=db.prepare('INSERT INTO network_modes_list(one,ids,received_at) VALUES(1,?,?) ON CONFLICT(one) DO UPDATE SET ids=excluded.ids,received_at=excluded.received_at');
  const forget=db.prepare('DELETE FROM network_modes WHERE id=?');

  /** Jedna wiadomość mostu: stan trybu albo („*”) lista widocznych trybów. Zła wartość odrzuca całość. */
  function accept(input){
    if(input?.mode==='*'){
      need(input.version===1&&Array.isArray(input.modes)&&input.modes.length<=MOST&&input.modes.every(id=>typeof id==='string'&&ID.test(id)));
      ids=[...new Set(input.modes)];listAt=now();saveList.run(JSON.stringify(ids),listAt);
      for(const id of [...modes.keys()])if(!ids.includes(id)){modes.delete(id);forget.run(id);}
      return;
    }
    const mode=parseMode(input),before=modes.get(mode.id);need(before||modes.size<MOST);
    const lists=input.data===undefined?before?.lists??null:parseLists(input.data),at=now();
    modes.set(mode.id,{mode,lists,at});save.run(mode.id,JSON.stringify(mode),lists?JSON.stringify(lists):null,at);
  }
  const newest=()=>Math.max(listAt,...[...modes.values()].map(one=>one.at));
  /** Kolejność z Lobby. Gdy Lobby milczy, zostają nazwy i terminy, ale bez udawania, że znamy stan. */
  function view(){
    const at=modes.size||ids?newest():0,fresh=at>0&&now()-at<FRESH,order=id=>{const place=ids?ids.indexOf(id):-1;return place<0?MOST:place;};
    return {version:1,known:!!ids,fresh,updatedAt:at||null,modes:[...modes.values()].filter(one=>!ids||ids.includes(one.mode.id)).sort((a,b)=>order(a.mode.id)-order(b.mode.id)||a.mode.id.localeCompare(b.mode.id))
      .map(({mode,lists})=>({...mode,access:fresh?mode.access:null,players:fresh?mode.players:null,lists:!!lists?.length}))};
  }
  /** Prawda tylko wtedy, gdy Lobby powiedziało, które tryby gracze widzą, a tego wśród nich nie ma. */
  const hidden=id=>!!ids&&!ids.includes(id);
  function handle(req,res){
    const path=(req.url||'').split('?')[0];if(path!=='/api/modes'&&path!=='/api/modes/rankingi')return false;
    const reply=(code,value)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':code===200?'public, max-age=5':'no-store','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:JSON.stringify(value));return true;};
    if(!['GET','HEAD'].includes(req.method))return reply(405,{error:'Niedozwolona metoda.'});
    if(path==='/api/modes')return reply(200,view());
    const found=modes.get(new URL(req.url,'http://localhost').searchParams.get('tryb')||'');
    return found&&!hidden(found.mode.id)?reply(200,{id:found.mode.id,label:found.mode.label,edition:found.mode.edition,updatedAt:found.at,lists:found.lists||[]}):reply(404,{error:'Nie ma takiego trybu.'});
  }
  return {accept,view,hidden,handle};
}
