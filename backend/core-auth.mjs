import {randomBytes,createHash} from 'node:crypto';
import {transaction} from './store.mjs';
import {createCoreClient,validateSpendingPosition} from './core-client.mjs';
import {equalSecret} from './paybylink.mjs';
import {skinPng} from './skins.mjs';
import {SESSION_SECONDS,SESSION_MS} from './session-policy.mjs';
import {createDiscordAuth} from './discord-auth.mjs';
import {adminRole} from './admin-policy.mjs';
const random=()=>randomBytes(32).toString('base64url');
const hash=value=>createHash('sha256').update(value).digest('hex');
const fail=(status,message)=>{throw Object.assign(new Error(message),{status});};

export function createCoreAuth({db,env,fetcher,now,httpTest,body,cookie,readCookie,send,rate,bridge,migrateSession=()=>{}}){
  const configured=!!env.CORE_API_KEY&&!httpTest&&(bridge||!!env.CORE_API_URL);
  const client=configured?(bridge||createCoreClient({url:env.CORE_API_URL,key:env.CORE_API_KEY,fetcher})):null;
  const ownerRequired=env.CORE_LOGIN_OWNER==='discord';
  if(env.CORE_LOGIN_OWNER&&!['discord','code'].includes(env.CORE_LOGIN_OWNER))throw Error('Niepoprawny CORE_LOGIN_OWNER');
  const connected=()=>!!configured&&(!bridge||bridge.available);
  const discord=createDiscordAuth({db,env,fetcher,now,readCookie,cookie,send,rate,client,enabled:()=>connected()&&(!bridge||bridge.ownerIdentity)});
  const enabled=()=>connected()&&(!ownerRequired||discord.configured&&(!bridge||bridge.ownerIdentity));
  const pendingProfiles=new Map();
  function session(req,csrf=false){
    const token=readCookie(req,'rawcraft_session');
    const value=token&&db.prepare('SELECT s.* FROM core_sessions s JOIN core_accounts a ON a.account_id=s.account_id WHERE s.token_hash=? AND s.expires_at>? AND a.retired_at IS NULL').get(hash(token),now());
    if(!value)fail(401,'Zaloguj się kodem z Minecrafta.');
    if(ownerRequired&&!db.prepare('SELECT 1 FROM core_account_owners WHERE account_id=?').get(value.account_id))fail(401,'Potwierdź ponownie konto przez Discord i kod z gry.');
    if(csrf&&!equalSecret(req.headers['x-csrf-token'],value.csrf))fail(403,'Odśwież formularz i spróbuj ponownie.');
    return value;
  }
  function save(profile){
    const existing=db.prepare('SELECT uuid,retired_at FROM core_accounts WHERE account_id=?').get(profile.accountId);
    if(existing&&existing.retired_at!==null)fail(401,'Poprzednie konto zostalo zarchiwizowane. Pobierz nowy kod /strona na aktualnym koncie.');
    const collision=db.prepare('SELECT account_id FROM core_accounts WHERE uuid=? AND retired_at IS NULL').get(profile.uuid);
    if(existing&&existing.uuid!==profile.uuid||collision&&collision.account_id!==profile.accountId)fail(502,'Niezgodne powiązanie konta w core. Skontaktuj się z administracją.');
    db.prepare(`INSERT INTO core_accounts(account_id,uuid,nickname,rank,balance,money,play_seconds,updated_at) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(account_id) DO UPDATE SET
      nickname=excluded.nickname,rank=excluded.rank,balance=excluded.balance,money=excluded.money,play_seconds=excluded.play_seconds,updated_at=excluded.updated_at`)
      .run(profile.accountId,profile.uuid,profile.nickname,profile.rank,profile.balanceGrosze,profile.moneyGrosze,profile.playSeconds,now());
    if(profile.skin)db.prepare('INSERT INTO core_skins VALUES(?,?,?,?) ON CONFLICT(account_id) DO UPDATE SET texture=excluded.texture,model=excluded.model,updated_at=excluded.updated_at').run(profile.accountId,profile.skin.texture,profile.skin.model,now());
    if(profile.rawcoins)db.prepare('INSERT INTO core_rawcoins VALUES(?,?,?,?,?) ON CONFLICT(account_id) DO UPDATE SET balance=excluded.balance,days=excluded.days,history=excluded.history,updated_at=excluded.updated_at')
      .run(profile.accountId,profile.rawcoins.balance,JSON.stringify(profile.rawcoins.earnedDays),JSON.stringify(profile.rawcoins.history),now());
    const position=validateSpendingPosition(profile.spendingPosition);
    if(position&&position.observedAt<=now()+120000)db.prepare('INSERT INTO core_spending_positions VALUES(?,?,?) ON CONFLICT(account_id) DO UPDATE SET place=excluded.place,observed_at=excluded.observed_at WHERE excluded.observed_at>=core_spending_positions.observed_at').run(profile.accountId,position.place,position.observedAt);
  }
  function publicProfile(accountId,syncPending=false){
    const p=db.prepare('SELECT * FROM core_accounts WHERE account_id=? AND retired_at IS NULL').get(accountId);
    if(!p)fail(401,'Połącz ponownie konto Minecraft.');
    const skin=db.prepare('SELECT texture,model FROM core_skins WHERE account_id=?').get(accountId)||null;
    const spendingPosition=db.prepare('SELECT place,observed_at AS observedAt FROM core_spending_positions WHERE account_id=?').get(accountId)||null;
    const coinRow=db.prepare('SELECT balance,days,history FROM core_rawcoins WHERE account_id=?').get(accountId);
    let rawcoins=null;
    if(coinRow){try{rawcoins={balanceGrosze:coinRow.balance,earnedDays:JSON.parse(coinRow.days),history:JSON.parse(coinRow.history)};}catch{rawcoins=null;}}
    return {uuid:p.uuid,nickname:p.nickname,rank:p.rank,balanceGrosze:p.balance,moneyGrosze:p.money,playSeconds:p.play_seconds,kills:null,updatedAt:p.updated_at,syncPending,skin,spendingPosition,rawcoins,canAdmin:ownerRequired&&!!adminRole(p.rank)&&!!db.prepare('SELECT 1 FROM core_account_owners WHERE account_id=?').get(accountId)};
  }
  async function refresh(accountId){
    const cached=db.prepare('SELECT updated_at FROM core_accounts WHERE account_id=?').get(accountId);
    if(cached&&now()-cached.updated_at<30000)return;
    if(!pendingProfiles.has(accountId)){
      const owner=ownerRequired?db.prepare('SELECT discord_id FROM core_account_owners WHERE account_id=?').get(accountId):null;
      if(ownerRequired&&!owner)fail(401,'Potwierdź ponownie właściciela konta przez Discord.');
      const request=client.profile(accountId,owner?.discord_id).then(profile=>save(profile)).finally(()=>pendingProfiles.delete(accountId));
      pendingProfiles.set(accountId,request);
    }
    await pendingProfiles.get(accountId);
  }
  async function handle(req,res,path,method,ip){
    if(ownerRequired&&await discord.handle(req,res,path,method,ip))return true;
    if(!['/api/me','/api/me/skin','/api/auth/session','/api/auth/context','/api/auth/exchange','/api/auth/logout','/api/auth/start','/api/auth/poll'].includes(path))return false;
    if(method==='GET'&&path==='/api/auth/session'){
      const s=session(req);send(res,200,{sessionExpiresAt:s.expires_at,serverTime:now()});
    }else if(method==='GET'&&path==='/api/auth/context'){
      if(!enabled())fail(503,'Logowanie będzie dostępne po połączeniu z serwerem Minecraft.');
      rate(ip+':context',40,600000);
      if(ownerRequired&&!discord.proof(req)){send(res,200,{discordRequired:true,discordVerified:false});return true;}
      db.prepare('DELETE FROM core_login_contexts WHERE expires_at<=?').run(now());
      const previous=readCookie(req,'rawcraft_login');
      const current=previous&&db.prepare('SELECT * FROM core_login_contexts WHERE token_hash=?').get(hash(previous));
      if(current){send(res,200,{csrf:current.csrf,...(ownerRequired?{discordRequired:true,discordVerified:true}:{})});return true;}
      const token=random(),csrf=random();
      db.prepare('INSERT INTO core_login_contexts VALUES(?,?,?)').run(hash(token),csrf,now()+600000);
      cookie(res,'rawcraft_login',token,600);send(res,200,{csrf,...(ownerRequired?{discordRequired:true,discordVerified:true}:{})});
    }else if(method==='POST'&&path==='/api/auth/exchange'){
      if(!enabled())fail(503,'Połączenie z Minecraftem jest chwilowo niedostępne.');
      rate(ip+':exchange',8,600000);
      const owner=ownerRequired?discord.proof(req):null;
      if(ownerRequired&&!owner)fail(401,'Najpierw potwierdź swoje konto Discord.');
      const token=readCookie(req,'rawcraft_login');
      const context=token&&db.prepare('SELECT * FROM core_login_contexts WHERE token_hash=? AND expires_at>?').get(hash(token),now());
      if(!context||!equalSecret(req.headers['x-csrf-token'],context.csrf))fail(403,'Odśwież formularz i spróbuj ponownie.');
      const data=await body(req),code=typeof data.code==='string'?data.code.trim():'';
      if(!/^[\x21-\x7e]{1,32}$/.test(code))fail(400,'Wklej kod otrzymany po wpisaniu /strona w grze (maksymalnie 32 znaki).');
      // Zużyj kontekst przed żądaniem sieciowym: ten sam kod nigdy nie jest automatycznie ponawiany.
      const consumed=db.prepare('DELETE FROM core_login_contexts WHERE token_hash=?').run(hash(token));
      if(!consumed.changes)fail(409,'Logowanie jest już sprawdzane. Pobierz nowy kod, jeśli wynik nie został potwierdzony.');
      const identity=ownerRequired?await client.identity(owner.discord_id):null;
      const profile=await client.exchange(code,ownerRequired?{playerUuid:identity.uuid,discordId:owner.discord_id}:undefined),sessionToken=random(),csrf=random(),expiresAt=now()+SESSION_MS;
      if(ownerRequired&&profile.uuid!==identity.uuid)fail(502,'Core zwrócił konto innego właściciela.');
      let firstConnection=false;
      transaction(db,()=>{
        firstConnection=!db.prepare('SELECT 1 FROM core_accounts WHERE account_id=?').get(profile.accountId);
        save(profile);
        if(ownerRequired){
          const previous=db.prepare('SELECT discord_id FROM core_account_owners WHERE account_id=?').get(profile.accountId);
          if(previous&&previous.discord_id!==owner.discord_id)fail(401,'Zmienił się właściciel konta. Skontaktuj się z administracją.');
          db.prepare('INSERT INTO core_account_owners VALUES(?,?,?) ON CONFLICT(account_id) DO UPDATE SET verified_at=excluded.verified_at').run(profile.accountId,owner.discord_id,now());
        }
        db.prepare('DELETE FROM core_sessions WHERE expires_at<=? OR token_hash=? OR account_id=?').run(now(),hash(readCookie(req,'rawcraft_session')),profile.accountId);
        db.prepare('INSERT INTO core_sessions VALUES(?,?,?,?)').run(hash(sessionToken),profile.accountId,csrf,expiresAt);
      });
      cookie(res,'rawcraft_login','',0);cookie(res,'rawcraft_session',sessionToken,SESSION_SECONDS);
      if(ownerRequired)discord.clear(req,res);
      send(res,200,{player:publicProfile(profile.accountId),csrf,firstConnection,sessionExpiresAt:expiresAt,serverTime:now()});
    }else if(method==='GET'&&path==='/api/me/skin'){
      const s=session(req),skin=db.prepare('SELECT texture,model FROM core_skins WHERE account_id=?').get(s.account_id);
      if(!skin)fail(404,'Skin nie jest jeszcze dostępny. Wejdź na serwer Minecraft i odśwież profil.');
      const requested=new URL(req.url,'http://localhost').searchParams.get('texture');
      if(requested&&requested!==skin.texture)fail(404,'Odśwież profil, aby pobrać aktualnego skina.');
      let bytes;try{bytes=await skinPng(skin.texture);}catch{fail(502,'Skin jest chwilowo niedostępny.');}
      session(req);
      res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'private, max-age=86400','X-Content-Type-Options':'nosniff'});res.end(bytes);
    }else if(method==='GET'&&path==='/api/me'){
      if(!configured)fail(401,'Zaloguj się kodem z Minecrafta.');
      const s=session(req);let syncPending=false;
      try{await refresh(s.account_id);}catch(error){
        if(error.status===401){db.prepare('DELETE FROM core_sessions WHERE token_hash=?').run(s.token_hash);cookie(res,'rawcraft_session','',0);throw error;}
        syncPending=true;
      }
      session(req);
      migrateSession(req,res,s);
      send(res,200,{player:publicProfile(s.account_id,syncPending),csrf:s.csrf,sessionExpiresAt:s.expires_at,serverTime:now()});
    }else if(method==='POST'&&path==='/api/auth/logout'){
      const s=session(req,true);db.prepare('DELETE FROM core_sessions WHERE token_hash=?').run(s.token_hash);
      if(ownerRequired)discord.clear(req,res);
      cookie(res,'rawcraft_session','',0);send(res,200,{ok:true});
    }else if(method==='POST'&&['/api/auth/start','/api/auth/poll'].includes(path)){
      fail(410,'Logowanie zostało zmienione. Odśwież stronę i wklej kod z komendy /strona.');
    }else fail(404,'Nie znaleziono operacji.');
    return true;
  }
  async function authorizeAdmin(req,csrf=false){
    const s=session(req,csrf);
    if(!ownerRequired||!connected()||bridge&&!bridge.ownerIdentity)fail(503,'Nie można teraz potwierdzić rangi na serwerze. Spróbuj później.');
    const owner=db.prepare('SELECT discord_id FROM core_account_owners WHERE account_id=?').get(s.account_id);
    if(!owner)fail(403,'Potwierdź właściciela konta przez Discord.');
    // Uprawnienia nie korzystają z cache profilu ani rangi przesłanej przez przeglądarkę.
    let profile;try{profile=await client.profile(s.account_id,owner.discord_id);}catch(error){if(error.status===401)throw error;fail(503,'Nie można teraz potwierdzić rangi na serwerze. Spróbuj później.');}
    const current=session(req,csrf),currentOwner=db.prepare('SELECT discord_id FROM core_account_owners WHERE account_id=?').get(s.account_id);
    if(current.account_id!==s.account_id||currentOwner?.discord_id!==owner.discord_id)fail(401,'Połącz ponownie konto Minecraft.');
    if(profile.accountId!==s.account_id)fail(403,'Nieprawidłowe powiązanie konta.');
    save(profile);const role=adminRole(profile.rank);if(!role)fail(403,'Panel jest dostępny dla rang Właściciel i Admin.');
    return{accountId:s.account_id,nickname:profile.nickname,role,csrf:s.csrf,expiresAt:s.expires_at};
  }
  return {get enabled(){return enabled();},get provider(){return ownerRequired?'discord':'code';},handle,session,authorizeAdmin,
    account:accountId=>db.prepare('SELECT * FROM core_accounts WHERE account_id=? AND retired_at IS NULL').get(accountId),
    invalidateProfile:accountId=>db.prepare('UPDATE core_accounts SET updated_at=0 WHERE account_id=?').run(accountId)};
}
