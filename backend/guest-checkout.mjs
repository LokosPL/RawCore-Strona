import{randomBytes,createHash}from'node:crypto';
import{equalSecret}from'./paybylink.mjs';
import{validateCheckoutRecipient}from'./core-client.mjs';
const hash=value=>createHash('sha256').update(value).digest('hex');
const fail=(status,message)=>{throw Object.assign(Error(message),{status});};
const keyPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export function checkoutEmail(value){
 if(typeof value!=='string'||value.length>254||!value.trim()||!/^[-A-Za-z0-9.!#$%&'*+/=?^_`{|}~]+@[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?\.[A-Za-z]{2,63}$/.test(value.trim())||value.includes('..'))fail(400,'Wpisz poprawny adres e-mail.');
 const [local,domain]=value.trim().split('@');if(local.length>64)fail(400,'Wpisz poprawny adres e-mail.');return local+'@'+domain.toLowerCase();
}
export function createGuestCheckout({db,auth,payments,bridge,body,cookie,readCookie,send,rate,now=Date.now}){
 const pending=new Map(),seconds=7*86400;
 function session(req,csrf=false){const token=readCookie(req,'rawcraft_checkout'),row=token&&db.prepare('SELECT * FROM guest_checkout_sessions WHERE token_hash=? AND expires_at>?').get(hash(token),now());if(!row)fail(401,'Otwórz ponownie formularz doładowania.');if(csrf&&!equalSecret(req.headers['x-csrf-token'],row.csrf))fail(403,'Odśwież formularz doładowania i spróbuj ponownie.');return row;}
 function ownOrder(req,id){
  const o=db.prepare('SELECT * FROM core_topup_orders WHERE id=?').get(id);if(!o)return null;
  try{const s=session(req);if(db.prepare('SELECT 1 FROM guest_checkout_orders WHERE order_id=? AND visitor_hash=?').get(id,s.token_hash))return o;}catch(e){if(e.status!==401)throw e;}
  try{if(auth.session(req).account_id===o.account_id)return o;}catch(e){if(e.status!==401)throw e;}return null;
 }
 async function handle(req,res,path,method,ip){
  if(!path.startsWith('/api/checkout/'))return false;
  if(path==='/api/checkout/context'&&method==='GET'){
   if(req.headers['sec-fetch-site']==='cross-site')fail(403,'Otwórz sklep na stronie RawCraft.');rate(ip+':checkout-context',40,600000);
   let s;try{s=session(req);}catch(e){if(e.status!==401)throw e;}
   if(!s){db.prepare('DELETE FROM guest_checkout_sessions WHERE expires_at<=?').run(now());const token=randomBytes(32).toString('base64url');s={token_hash:hash(token),csrf:randomBytes(32).toString('base64url'),expires_at:now()+seconds*1000};db.prepare('INSERT INTO guest_checkout_sessions VALUES(?,?,?)').run(s.token_hash,s.csrf,s.expires_at);cookie(res,'rawcraft_checkout',token,seconds);}
   send(res,200,{csrf:s.csrf,enabled:payments.guestReady()});return true;
  }
  if(path==='/api/checkout/orders'&&method==='POST'){
   const initial=session(req,true),input=await body(req),s=session(req,true);if(s.token_hash!==initial.token_hash)fail(403,'Odśwież formularz doładowania.');
   if(Object.keys(input).some(k=>!['nickname','email','amountGrosze','requestKey','consents'].includes(k))||typeof input.nickname!=='string'||!/^[A-Za-z0-9_]{3,16}$/.test(input.nickname)||!keyPattern.test(input.requestKey||''))fail(400,'Nick musi mieć od 3 do 16 znaków: litery, cyfry lub podkreślenie.');
   const email=checkoutEmail(input.email),fingerprint=hash(JSON.stringify({nickname:input.nickname.toLowerCase(),email,amount:input.amountGrosze,consents:input.consents})),jobKey=s.token_hash+':'+input.requestKey;
   const existing=()=>db.prepare('SELECT o.*,g.fingerprint FROM guest_checkout_orders g JOIN core_topup_orders o ON o.id=g.order_id WHERE g.visitor_hash=? AND g.request_key=?').get(s.token_hash,input.requestKey);
   let old=existing();if(old){if(!equalSecret(old.fingerprint,fingerprint))fail(409,'Dane zamówienia uległy zmianie. Otwórz ponownie formularz.');send(res,200,payments.summary(old));return true;}
   // Zapobiega dwóm równoległym linkom operatora dla tego samego kliknięcia.
   if(pending.has(jobKey)){const job=pending.get(jobKey);if(!equalSecret(job.fingerprint,fingerprint))fail(409,'Poczekaj na przygotowanie zamówienia.');await job.promise;old=existing();send(res,200,payments.summary(old));return true;}
   if(!payments.guestReady())fail(503,'Doładowania bez logowania są chwilowo niedostępne. Spróbuj ponownie za chwilę.');
   if(input.consents?.documents!==true||input.consents?.immediate!==true)fail(400,'Potwierdź wymagane oświadczenia przed płatnością.');
   if(!Number.isSafeInteger(input.amountGrosze)||input.amountGrosze<100||input.amountGrosze>50000||input.amountGrosze%100)fail(400,'Wybierz kwotę od 1 do 500 zł.');
   rate(ip+':guest-order',12,600000);rate(s.token_hash+':guest-order',10,600000);
   const promise=(async()=>{
    const account=validateCheckoutRecipient(await bridge.recipient(input.nickname),input.nickname);session(req,true);
    // Zewnętrzny formularz nie tworzy konta, sesji ani rangi gracza w bazie WWW.
    if(db.prepare('SELECT 1 FROM core_topup_orders WHERE account_id=? AND request_key=?').get(account.accountId,input.requestKey))fail(409,'Wygeneruj nowe zamówienie w formularzu.');
    try{return await payments.createOrder(account,{...input,email},id=>db.prepare('INSERT INTO guest_checkout_orders VALUES(?,?,?,?,?)').run(id,s.token_hash,input.requestKey,fingerprint,now()));}
    catch(e){const uncertain=existing();if(e.status===502&&uncertain)return uncertain;throw e;}
   })();pending.set(jobKey,{fingerprint,promise});
   try{send(res,201,payments.summary(await promise));}finally{pending.delete(jobKey);}return true;
  }
  if(method==='GET'&&/^\/api\/checkout\/orders\/[0-9a-f-]{36}$/.test(path)){
   rate(ip+':guest-order-status',90,60000);const order=ownOrder(req,path.split('/').pop());if(!order)fail(404,'Nie znaleziono zamówienia w tej przeglądarce. Możesz też zalogować się na konto odbiorcy, aby sprawdzić historię.');send(res,200,payments.summary(order));return true;
  }
  fail(404,'Nie znaleziono operacji sklepu.');
 }
 return{handle};
}
