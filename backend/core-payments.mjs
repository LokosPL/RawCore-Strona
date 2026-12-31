import {randomUUID} from 'node:crypto';
import {transaction} from './store.mjs';
import {createPayment} from './paybylink.mjs';
import {readOrderHistory} from './order-history.mjs';
import {checkoutEmail} from './guest-checkout.mjs';
import {createTopupMail} from './topup-mail.mjs';

const fail=(status,message)=>{throw Object.assign(new Error(message),{status});};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

// Tryb zapisany w zamowieniu pozostaje niezmienny po restarcie i ponowieniu webhooka.
export function createCorePayments({db,auth,bridge,env,payment,keysConfigured,topupSettings,legalSettings,fetcher,now,body,send,rate,mailer}){
  const mail=createTopupMail({db,env,now,...(mailer?{sender:mailer}:{})});
  const mode=env.PAYBYLINK_MODE,testMode=mode==='test';
  const documentsReady=legalSettings?.ready===true&&!!legalSettings.version?.trim()&&!!legalSettings.termsText?.trim()&&!!legalSettings.privacyText?.trim();
  const configured=env.PAYMENTS_ENABLED==='true'&&['test','live'].includes(mode)&&keysConfigured&&topupSettings.enabled&&(testMode||documentsReady);
  // Stary link testowy nie staje sie zakupem produkcyjnym po zmianie panelu operatora.
  // Zachowujemy cala historie oraz juz dostarczone testy, bez zmiany sald graczy.
  if(mode==='live')db.prepare("UPDATE core_topup_orders SET status='cancelled',payment_url=NULL WHERE test_mode=1 AND status IN ('creating','pending','verification','paid')").run();
  const ready=()=>!!configured&&bridge?.walletTopups===true&&bridge.supportsTopup(testMode);
  const allowed=account=>!!account;
  function enabledFor(req){try{return ready()&&allowed(auth.account(auth.session(req).account_id));}catch{return false;}}
  function summary(o){return {id:o.id,nickname:o.nickname,status:o.status,amountGrosze:o.amount,paymentUrl:o.status==='cancelled'?null:o.payment_url,test:o.test_mode===1,items:[{id:'wallet-topup',type:'wallet_topup',name:'Doładowanie portfela',quantity:1,priceGrosze:o.amount,walletCreditGrosze:o.amount,bonusGrosze:o.bonus,totalCreditGrosze:o.total}]};}
  async function createOrder(account,data,onCreate=()=>{}){
      if(data.email!==undefined)data={...data,email:checkoutEmail(data.email)};
      if(data.items!==undefined)fail(400,'Sklep obsługuje wyłącznie doładowania.');
      if(data.consents?.documents!==true||data.consents?.immediate!==true)fail(400,'Potwierdź wymagane oświadczenia przed płatnością.');
      if(!legalSettings?.version||data.consents.version!==legalSettings.version)fail(409,'Odśwież stronę i zapoznaj się z aktualnymi dokumentami.');
      let quote;try{quote=globalThis.RawCraftTopups.quote(data.amountGrosze,topupSettings);}catch{fail(400,'Niepoprawna kwota doładowania.');}
      // Ten plugin ma stale 10% od 100 zl; zmiana zasad w konfiguracji wymaga zgodnego pluginu.
      if(quote.bonusGrosze!==(quote.amountGrosze>=10000?quote.amountGrosze/10:0))fail(503,'Zasady bonusu wymagają aktualizacji konfiguracji.');
      const id=randomUUID();
      transaction(db,()=>{
        db.prepare(`INSERT INTO core_topup_orders(id,account_id,uuid,nickname,request_key,amount,bonus,total,status,created_at,test_mode) VALUES(?,?,?,?,?,?,?,?,?,?,?)`)
          .run(id,account.accountId,account.uuid,account.nickname,data.requestKey,quote.amountGrosze,quote.bonusGrosze,quote.totalCreditGrosze,'creating',now(),testMode?1:0);
        db.prepare('INSERT INTO core_topup_consents VALUES(?,?,?,?,?,?,?)').run(id,legalSettings.version,now(),globalThis.RawCraftTopups.consentCopy.documents,globalThis.RawCraftTopups.consentCopy.immediate,legalSettings.termsText||'',legalSettings.privacyText||'');
        mail.enqueue(id,data.email);
        onCreate(id);
      });
      try{
        const result=await createPayment({id,amount:quote.amountGrosze,...(data.email?{email:data.email}:{})},payment,fetcher);
        const current=db.prepare('SELECT transaction_id FROM core_topup_orders WHERE id=?').get(id);
        if(current.transaction_id&&current.transaction_id!==result.transactionId)throw Error('Niezgodna transakcja');
        db.prepare("UPDATE core_topup_orders SET transaction_id=?,payment_url=?,status=CASE WHEN status='creating' THEN 'pending' ELSE status END WHERE id=?").run(result.transactionId,result.url,id);
      }catch{
        db.prepare("UPDATE core_topup_orders SET status='verification' WHERE id=? AND status='creating'").run(id);
        fail(502,'Nie potwierdzono utworzenia linku. Sprawdź status tego samego zamówienia przed kolejną próbą.');
      }
      return db.prepare('SELECT * FROM core_topup_orders WHERE id=?').get(id);
  }
  async function handle(req,res,path,method,ip){
    if(path!=='/api/orders'&&!path.startsWith('/api/orders/'))return false;
    if(method==='GET'&&path==='/api/orders'){
      const s=auth.session(req);
      send(res,200,readOrderHistory(db,'core',s.account_id,new URL(req.url,'https://rawcraft.pl').searchParams,now()));
    }else if(method==='POST'&&path==='/api/orders'){
      const s=auth.session(req,true),account=auth.account(s.account_id);rate(ip+':order',12,600000);
      if(!configured)fail(503,'Doładowania są obecnie niedostępne.');
      if(!allowed(account))fail(401,'Połącz ponownie konto Minecraft.');
      const data=await body(req);
      auth.session(req,true);
      if(!uuid.test(data.requestKey||''))fail(400,'Niepoprawny identyfikator zamówienia.');
      const existing=db.prepare('SELECT * FROM core_topup_orders WHERE account_id=? AND request_key=?').get(s.account_id,data.requestKey);
      if(existing){send(res,200,summary(existing));return true;}
      if(!ready())fail(503,'Serwer Minecraft nie jest jeszcze gotowy do doładowań.');
      const order=await createOrder({...account,accountId:s.account_id},data);
      send(res,201,summary(order));
    }else if(method==='GET'&&/^\/api\/orders\/[0-9a-f-]+$/.test(path)){
      const s=auth.session(req),order=db.prepare('SELECT * FROM core_topup_orders WHERE id=? AND account_id=?').get(path.split('/').pop(),s.account_id);
      if(!order)fail(404,'Nie znaleziono zamówienia.');send(res,200,summary(order));
    }else fail(404,'Nie znaleziono operacji.');
    return true;
  }
  // Wywolywane dopiero po weryfikacji podpisu operatora w API. Sam powrot z bramki niczego nie nalicza.
  function notify(data){
    const order=typeof data.control==='string'&&db.prepare('SELECT * FROM core_topup_orders WHERE id=?').get(data.control);
    if(!order)return false;
    if(order.status==='cancelled'||mode==='live'&&order.test_mode===1)return true;
    if(order.test_mode===0&&/^test$/i.test(data.paymentType))fail(409,'Powiadomienie testowe nie potwierdza rzeczywistej wpłaty.');
    transaction(db,()=>{
      if(Math.round(data.amountPaid*100)!==order.amount||Math.abs(data.amountPaid*100-order.amount)>0.0001||order.transaction_id&&order.transaction_id!==data.transactionId)fail(409,'Niezgodna transakcja.');
      db.prepare("UPDATE core_topup_orders SET transaction_id=?,status=CASE WHEN status='fulfilled' THEN status ELSE 'paid' END,paid_at=COALESCE(paid_at,?) WHERE id=?").run(data.transactionId,now(),order.id);
    });
    // Potwierdzenie umowy wychodzi razem z wpłatą; doładowanie nie czeka na serwer poczty.
    mail.deliver().catch(()=>{});
    return true;
  }
  let running=null;
  async function deliver(){
    if(!bridge?.walletTopups)return;
    const rows=db.prepare("SELECT * FROM core_topup_orders WHERE status='paid' AND retry_at<=? ORDER BY paid_at LIMIT 10").all(now());
    for(const o of rows){
      // Wylaczenie nowych platnosci nie zatrzymuje dostarczania juz potwierdzonych zamowien.
      if(![0,1].includes(o.test_mode)||!bridge.supportsTopup(o.test_mode===1))continue;
      if(mode==='live'&&o.test_mode===1)continue;
      db.prepare('UPDATE core_topup_orders SET attempts=attempts+1,retry_at=? WHERE id=?').run(now()+Math.min(60000,5000*2**Math.min(o.attempts,4)),o.id);
      try{
        const receipt=await bridge.topup({orderId:o.id,accountId:o.account_id,uuid:o.uuid,amountCents:o.amount,bonusCents:o.bonus,totalCents:o.total,test:o.test_mode===1});
        if(receipt.receipt!=='rcw:'+o.id)throw Error('Niezgodne potwierdzenie');
        db.prepare("UPDATE core_topup_orders SET status='fulfilled',receipt=?,fulfilled_at=COALESCE(fulfilled_at,?) WHERE id=? AND status='paid'").run(receipt.receipt,now(),o.id);
        auth.invalidateProfile(o.account_id);
      }catch{/* Wynik niepewny: ten sam orderId wraca do kolejki, nigdy nowe naliczenie. */}
    }
  }
  function fulfill(){mail.deliver().catch(()=>{});if(!running)running=deliver().finally(()=>{running=null;});return running;}
  return {handle,notify,fulfill,mailState:mail.state,enabledFor,testMode,createOrder,summary,guestReady:()=>ready()&&bridge?.guestCheckout===true};
}
