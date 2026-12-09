import {equalSecret} from './paybylink.mjs';
import {bridgeToken} from './core-bridge.mjs';

// The Lobby asks (on a player's join) which recent posts the player has not liked yet, to remind them in the chat:
// "Pojawiły się 2 nowe posty — obczaj i polub". Same key as the core bridge; only UUIDs go in, ids and titles come out.
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const RECENT=21*86400000;
export function postTime(post){
  if(Number.isSafeInteger(post.publishAt))return post.publishAt;
  const day=Date.parse(String(post.date||'')+'T12:00:00Z');
  return Number.isFinite(day)?day:0;
}
// A short description for the in-game mailbox: the post's excerpt, else its first paragraph, as plain text.
function excerptOf(post){
  const source=String(post.excerpt||(Array.isArray(post.paragraphs)?post.paragraphs.find(p=>typeof p==='string'&&p.trim()):'')||'');
  return source.replace(/[*`#]+/g,'').replace(/\s+/g,' ').trim().slice(0,420);
}
export function recentPosts(content,now=Date.now(),all=false){
  return content.publishedNews().filter(post=>(all||post.engagement?.likes!==false)&&now-postTime(post)<=RECENT)
    .sort((a,b)=>postTime(b)-postTime(a)).slice(0,5).map(post=>({id:post.id,title:String(post.title||'').slice(0,120),publishedAt:postTime(post),category:String(post.category||'').slice(0,40),excerpt:excerptOf(post)}));
}
export function createNewsNudge({db,content,key,now=Date.now}){
  const expected=key?'Bearer '+bridgeToken(key):null;
  return async function handle(req,res){
    if(req.url!=='/api/core-bridge/news')return false;
    const reply=(status,value)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(value));};
    if(req.method!=='POST'){reply(405,{error:'Niedozwolona metoda.'});return true;}
    if(!expected||!equalSecret(req.headers.authorization,expected)||req.headers.origin){reply(401,{error:'Brak dostępu.'});return true;}
    let input;
    try{
      const chunks=[];let size=0;
      for await(const chunk of req){size+=chunk.length;if(size>16384)throw Error();chunks.push(chunk);}
      input=JSON.parse(Buffer.concat(chunks).toString('utf8'));
      if(!input||input.version!==1||!Array.isArray(input.players)||input.players.length>60||!input.players.every(p=>typeof p==='string'&&UUID.test(p)))throw Error();
    }catch{reply(400,{error:'Niepoprawne dane.'});return true;}
    const posts=recentPosts(content,now()),ids=posts.map(p=>p.id),players={};
    for(const uuid of new Set(input.players.map(p=>p.toLowerCase()))){
      const accounts=db.prepare('SELECT account_id FROM core_accounts WHERE lower(uuid)=? AND retired_at IS NULL').all(uuid).map(r=>r.account_id);
      const liked=new Set(accounts.length&&ids.length?db.prepare(`SELECT DISTINCT post_id FROM news_likes WHERE account_id IN (${accounts.map(()=>'?').join(',')}) AND post_id IN (${ids.map(()=>'?').join(',')})`).all(...accounts,...ids).map(r=>r.post_id):[]);
      players[uuid]={account:accounts.length>0,unliked:ids.filter(id=>!liked.has(id))};
    }
    reply(200,{version:1,posts,news:recentPosts(content,now(),true),players});
    return true;
  };
}
