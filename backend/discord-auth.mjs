import {randomBytes,createHash} from 'node:crypto';
import {transaction} from './store.mjs';
import {equalSecret} from './paybylink.mjs';
const random=()=>randomBytes(32).toString('base64url');
const hash=value=>createHash('sha256').update(value).digest('hex');
const snowflake=value=>typeof value==='string'&&/^[0-9]{15,22}$/.test(value);
const fail=(status,message)=>{throw Object.assign(new Error(message),{status});};

export function createDiscordAuth({db,env,fetcher,now,readCookie,cookie,send,rate,client,enabled}){
  const origin=new URL(env.PUBLIC_ORIGIN||'http://localhost:3214').origin;
  const clientId=env.DISCORD_CLIENT_ID||'',secret=env.DISCORD_CLIENT_SECRET||'';
  const redirect=env.DISCORD_REDIRECT_URI||origin+'/api/auth/discord/callback';
  const configured=origin.startsWith('https://')&&snowflake(clientId)&&secret.length>=16&&secret.length<=256&&!/\s/.test(secret)&&redirect===origin+'/api/auth/discord/callback';
  function proof(req){
    const token=readCookie(req,'rawcraft_discord');
    return token?db.prepare('SELECT discord_id,expires_at FROM core_discord_proofs WHERE token_hash=? AND expires_at>?').get(hash(token),now())||null:null;
  }
  function clear(req,res){
    const token=readCookie(req,'rawcraft_discord');
    if(token)db.prepare('DELETE FROM core_discord_proofs WHERE token_hash=?').run(hash(token));
    cookie(res,'rawcraft_discord','',0);
  }
  function browserCookie(res,value,seconds){
    // Lax jest potrzebne tylko dla jednorazowego powrotu z Discorda.
    const previous=res.getHeader('Set-Cookie')||[];
    res.setHeader('Set-Cookie',[...previous,`rawcraft_oauth=${value}; Path=/api; HttpOnly; SameSite=Lax; Max-Age=${seconds}; Secure`]);
  }
  function finish(res,result){
    res.writeHead(303,{Location:origin+'/?discord='+result,'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'});res.end();
  }
  async function json(url,options){
    const response=await fetcher(url,{...options,redirect:'error',signal:AbortSignal.timeout(6500)});
    if(!response.ok)throw Error('Discord odmowil uwierzytelnienia');
    let size=0;const chunks=[];
    for await(const chunk of response.body){size+=chunk.length;if(size>16384)throw Error('Za duza odpowiedz Discord');chunks.push(chunk);}
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  }
  async function handle(req,res,path,method,ip){
    if(!path.startsWith('/api/auth/discord/'))return false;
    if(path==='/api/auth/discord/start'&&method==='POST'){
      if(!configured||!enabled())fail(503,'Logowanie Discord jest chwilowo niedostępne.');
      rate(ip+':discord-start',10,600000);
      const state=random(),browser=random(),verifier=random();
      transaction(db,()=>{
        db.prepare('DELETE FROM core_discord_states WHERE expires_at<=?').run(now());
        db.prepare('DELETE FROM core_discord_proofs WHERE expires_at<=?').run(now());
        const previous=readCookie(req,'rawcraft_oauth');
        if(previous)db.prepare('DELETE FROM core_discord_states WHERE browser_hash=?').run(hash(previous));
        db.prepare('INSERT INTO core_discord_states VALUES(?,?,?,?)').run(hash(state),hash(browser),verifier,now()+600000);
      });
      browserCookie(res,browser,600);
      const url=new URL('https://discord.com/oauth2/authorize');
      url.search=new URLSearchParams({client_id:clientId,response_type:'code',redirect_uri:redirect,scope:'identify',state,code_challenge:createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256'}).toString();
      send(res,200,{url:url.href});return true;
    }
    if(path==='/api/auth/discord/callback'&&method==='GET'){
      rate(ip+':discord-callback',20,600000);
      const query=new URL(req.url,origin).searchParams,state=query.get('state'),browser=readCookie(req,'rawcraft_oauth');
      if(!configured||!state||!/^[A-Za-z0-9_-]{43}$/.test(state)||!browser){finish(res,'expired');return true;}
      let context;
      transaction(db,()=>{
        const row=db.prepare('SELECT * FROM core_discord_states WHERE state_hash=? AND expires_at>?').get(hash(state),now());
        if(row&&equalSecret(row.browser_hash,hash(browser))){context=row;db.prepare('DELETE FROM core_discord_states WHERE state_hash=?').run(hash(state));}
      });
      if(!context){finish(res,'expired');return true;}
      browserCookie(res,'',0);
      if(query.has('error')){finish(res,'cancelled');return true;}
      const code=query.get('code'),issuer=query.get('iss');
      if(!code||code.length>2048||issuer&&issuer!=='https://discord.com'){finish(res,'failed');return true;}
      try{
        const token=await json('https://discord.com/api/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded',Authorization:'Basic '+Buffer.from(clientId+':'+secret).toString('base64')},body:new URLSearchParams({grant_type:'authorization_code',code,redirect_uri:redirect,code_verifier:context.verifier}).toString()});
        if(token.token_type?.toLowerCase()!=='bearer'||typeof token.access_token!=='string'||!token.access_token||token.access_token.length>2048||!String(token.scope||'').split(' ').includes('identify'))throw Error('Niepoprawny token Discord');
        const user=await json('https://discord.com/api/v10/users/@me',{headers:{Authorization:'Bearer '+token.access_token}});
        if(!snowflake(user.id))throw Error('Niepoprawna tozsamosc Discord');
        await client.identity(user.id);
        const proofToken=random();
        transaction(db,()=>{
          const previous=readCookie(req,'rawcraft_discord');
          if(previous)db.prepare('DELETE FROM core_discord_proofs WHERE token_hash=?').run(hash(previous));
          db.prepare('INSERT INTO core_discord_proofs VALUES(?,?,?)').run(hash(proofToken),user.id,now()+600000);
        });
        cookie(res,'rawcraft_discord',proofToken,600);finish(res,'ok');
      }catch(error){finish(res,error.status===401?'unlinked':'failed');}
      return true;
    }
    fail(404,'Nie znaleziono operacji logowania.');
  }
  return {configured,proof,clear,handle};
}
