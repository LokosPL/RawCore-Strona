/**
 * Zaproszenie na Discord. Lobby wysyła przez most dokładnie ten link, który pokazuje /discord w grze: bot sprawdza go
 * w Discordzie, a gdy ktoś go usunie, robi nowy. Strona zapamiętuje ostatni dobry link w bazie, więc działa on także
 * po restarcie strony i wtedy, gdy Lobby jest wyłączone. Wszystkie przyciski prowadzą na adres /discord.
 */
export const validInvite=value=>typeof value==='string'&&/^https:\/\/(?:discord\.gg\/|discord\.com\/invite\/)[A-Za-z0-9_-]{2,80}$/.test(value);

export function createDiscordInvite({db,fallback='',now=Date.now}){
  db.exec('CREATE TABLE IF NOT EXISTS discord_invite (id INTEGER PRIMARY KEY CHECK(id=1), url TEXT NOT NULL, confirmed_at INTEGER NOT NULL)');
  const row=db.prepare('SELECT url,confirmed_at FROM discord_invite WHERE id=1').get();
  let url=validInvite(row?.url)?row.url:'',confirmedAt=url?row.confirmed_at:0;
  const spare=validInvite(fallback)?fallback:'';
  /** Link z bota. Wszystko inne niż prawdziwe zaproszenie jest pomijane i zostaje poprzedni link. */
  function accept(value){
    if(!validInvite(value))return false;
    const at=now();
    // Ten sam link przychodzi co kilka sekund; wystarczy zapis raz na godzinę.
    if(value===url&&at-confirmedAt<3600000)return true;
    db.prepare('INSERT INTO discord_invite VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET url=excluded.url,confirmed_at=excluded.confirmed_at').run(value,at);
    url=value;confirmedAt=at;return true;
  }
  const current=()=>url||spare||null;
  function handle(req,res){
    const path=(req.url||'').split('?')[0];
    if(path!=='/discord'&&path!=='/discord/')return false;
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'}).end();return true;}
    res.writeHead(302,{Location:current()||'/kontakt','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex'});res.end();return true;
  }
  return {accept,current,handle,get confirmedAt(){return confirmedAt||null;}};
}
