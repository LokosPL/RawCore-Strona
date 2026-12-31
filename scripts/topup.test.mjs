import test from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import tls from 'node:tls';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import '../dist/doladowania.js';
import {openStore} from '../backend/store.mjs';
import {createCorePayments} from '../backend/core-payments.mjs';
import {confirmation,header,mailSettings,message,seller,smtpSend} from '../backend/topup-mail.mjs';
import {readConfig} from './check-config.mjs';

const configuration=readConfig(),topups=globalThis.RawCraftTopups;
const smtp={SMTP_HOST:'smtp.example.com',SMTP_USER:'sklep@example.com',SMTP_PASSWORD:'tajne'};

test('a link from the game fills in only a real nick and an amount from the offer',()=>{
  assert.deepEqual(topups.gameLink('?nick=LokosPL&kwota=50'),{nickname:'LokosPL',amountGrosze:5000});
  assert.deepEqual(topups.gameLink('?nick=%3Cscript%3E&kwota=501'),{nickname:'',amountGrosze:0});
  assert.deepEqual(topups.gameLink('?kwota=-5'),{nickname:'',amountGrosze:0});assert.deepEqual(topups.gameLink(''),{nickname:'',amountGrosze:0});
});

test('the rules exclude refunds only the way the law allows',()=>{
  const terms=configuration.legal.termsText,part=terms.slice(terms.indexOf('§ 9.'),terms.indexOf('§ 10.'));
  for(const needed of ['nie zwraca za nie pieniędzy','art. 38 ust. 1','wyraźne oświadczenie','potwierdzenie zawarcia umowy','zachowuje prawo odstąpienia','płatność pobrano dwa razy','niepełnoletnia','niezgodności','Regulamin nie ogranicza praw'])
    assert.ok(part.includes(needed),needed);
  assert.match(topups.consentCopy.immediate,/od razu.*14 dni.*stracę prawo odstąpienia/);
  assert.ok(configuration.legal.version.includes('v1.6'));
  assert.deepEqual(seller(terms).length,3);assert.ok(seller(terms).join(' ').includes('rawcraft@gmail.com'));
});

function shop(sender,env=smtp,clock={now:1_800_000_000_000}){
  const db=openStore(':memory:');const errors=[];
  const payments=createCorePayments({db,auth:{invalidateProfile(){},session(){},account(){}},bridge:{walletTopups:true,guestCheckout:true,supportsTopup:()=>true,async topup(order){return {receipt:'rcw:'+order.orderId};}},
    env:{PAYMENTS_ENABLED:'true',PAYBYLINK_MODE:'live',...env},payment:{secret:'x',shopId:1,notifyUrl:'https://www.rawcraft.pl/n',returnUrl:'https://www.rawcraft.pl/r'},keysConfigured:true,topupSettings:configuration.topup,legalSettings:configuration.legal,
    fetcher:async()=>new Response(JSON.stringify({url:'https://secure.pbl.pl/x',transactionId:'t'+Math.random()}),{status:200,headers:{'content-type':'application/json'}}),now:()=>clock.now,body:null,send:null,rate(){},mailer:sender});
  return {db,payments,errors,clock};
}
const account={accountId:'a1',uuid:'00000000-0000-4000-8000-000000000001',nickname:'LokosPL'};
const consents={documents:true,immediate:true,version:configuration.legal.version};
async function order({payments,db},email='gracz@example.com'){
  let made;try{made=await payments.createOrder(account,{amountGrosze:10000,requestKey:crypto.randomUUID(),consents,email});}
  catch{made=db.prepare('SELECT * FROM core_topup_orders ORDER BY created_at DESC,rowid DESC').get();}
  return made;
}

test('a paid order is confirmed by e-mail exactly once, an unpaid one never',async()=>{
  const sent=[],place=shop(async(settings,mail)=>{sent.push(mail);});
  const one=await order(place);await place.payments.fulfill();assert.equal(sent.length,0,'nobody paid yet');
  place.payments.notify({control:one.id,amountPaid:100,transactionId:place.db.prepare('SELECT transaction_id AS t FROM core_topup_orders').get().t||'t',paymentType:'BLIK'});
  await new Promise(done=>setTimeout(done,20));await place.payments.fulfill();await place.payments.fulfill();
  assert.equal(sent.length,1);assert.equal(sent[0].to,'gracz@example.com');assert.equal(place.payments.mailState().sent,1);
  const body=Buffer.from(sent[0].data.split('Content-Transfer-Encoding: base64\r\n\r\n')[1].split('\r\n--')[0],'base64').toString('utf8');
  for(const needed of [one.id,'LokosPL','Cena całkowita: 100,00 zł','110,00 zł','Bartłomiej Motłoch',topups.consentCopy.immediate,topups.consentCopy.documents,'art. 38 ust. 1','14 dni'])assert.ok(body.includes(needed),needed);
  assert.ok(sent[0].data.includes('regulamin-rawcraft.txt'));place.db.close();
});

test('a mail server that is down does not stop the top-up and the mail is tried again',async()=>{
  let broken=true;const sent=[],place=shop(async(settings,mail)=>{if(broken)throw Error('nie działa');sent.push(mail);});
  const quiet=console.error;console.error=()=>{};
  try{
    const one=await order(place);place.payments.notify({control:one.id,amountPaid:100,transactionId:place.db.prepare('SELECT transaction_id AS t FROM core_topup_orders').get().t||'t',paymentType:'BLIK'});
    await new Promise(done=>setTimeout(done,20));await place.payments.fulfill();
    assert.equal(place.db.prepare('SELECT status FROM core_topup_orders').get().status,'fulfilled');assert.deepEqual(place.payments.mailState(),{status:'problem',waiting:1,sent:0});
    broken=false;await place.payments.fulfill();assert.equal(sent.length,0,'not before its time');place.clock.now+=61_000;await place.payments.fulfill();await new Promise(done=>setTimeout(done,20));
    assert.equal(sent.length,1);assert.equal(place.payments.mailState().status,'ready');
  }finally{console.error=quiet;place.db.close();}
});

test('the address of an order nobody paid for is forgotten after thirty days',async()=>{
  const place=shop(async()=>{});await order(place);assert.equal(place.db.prepare('SELECT COUNT(*) AS n FROM topup_confirmations').get().n,1);
  place.clock.now+=31*86400000;await place.payments.fulfill();await new Promise(done=>setTimeout(done,10));assert.equal(place.db.prepare('SELECT COUNT(*) AS n FROM topup_confirmations').get().n,0);place.db.close();
});

test('settings of the mailbox are complete or absent',()=>{
  assert.equal(mailSettings({}),null);assert.equal(mailSettings(smtp).port,465);assert.equal(mailSettings(smtp).from,'sklep@example.com');
  assert.throws(()=>mailSettings({SMTP_HOST:'smtp.example.com'}));assert.throws(()=>mailSettings({...smtp,SMTP_FROM:'a@b.pl>\r\nBcc: x@y.pl'}));
  for(const line of header('Potwierdzenie doładowania 100,00 zł • RawCraft').split('\r\n '))assert.ok(line.length<=75,line);
});

test('the mail goes out encrypted, with the password only after STARTTLS',async t=>{
  const folder=mkdtempSync(join(tmpdir(),'rawcraft-smtp-'));
  try{
    try{execFileSync('openssl',['req','-x509','-newkey','ec','-pkeyopt','ec_paramgen_curve:prime256v1','-nodes','-days','2','-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost','-keyout',join(folder,'k'),'-out',join(folder,'c')],{stdio:'ignore'});}
    catch{t.skip('brak openssl');return;}
    const key=readFileSync(join(folder,'k')),cert=readFileSync(join(folder,'c'));
    const run=async direct=>{
      const seen=[];let mail='';
      const talk=(socket,secure)=>{
        let reading=false,buffer='';socket.on('error',()=>{});
        socket.on('data',chunk=>{
          buffer+=chunk;
          for(let end;(end=buffer.indexOf('\r\n'))>=0;){
            const line=buffer.slice(0,end);buffer=buffer.slice(end+2);
            if(reading){if(line==='.'){reading=false;socket.write('250 ok\r\n');}else mail+=line+'\r\n';continue;}
            seen.push((secure?'tls ':'plain ')+line);
            if(line.startsWith('EHLO'))socket.write(secure?'250-hi\r\n250 AUTH PLAIN\r\n':'250-hi\r\n250-STARTTLS\r\n250 8BITMIME\r\n');
            else if(line==='STARTTLS'){socket.write('220 go\r\n');socket.removeAllListeners('data');talk(new tls.TLSSocket(socket,{isServer:true,key,cert}),true);return;}
            else if(line.startsWith('AUTH'))socket.write('235 ok\r\n');else if(line==='DATA'){reading=true;socket.write('354 go\r\n');}else if(line==='QUIT')socket.end('221 bye\r\n');else socket.write('250 ok\r\n');
          }
        });
      };
      const server=direct?tls.createServer({key,cert},socket=>{socket.write('220 hi\r\n');talk(socket,true);}):net.createServer(socket=>{socket.write('220 hi\r\n');talk(socket,false);});
      await new Promise(done=>server.listen(0,'127.0.0.1',done));
      const data=message({from:'sklep@example.com',to:'gracz@example.com',subject:'Próba',text:'Zażółć\r\n.kropka',attachment:{name:'a.txt',text:'§ 9'},id:'x-1',date:0});
      try{await smtpSend({host:'localhost',port:server.address().port,user:'u',password:'p'},{from:'sklep@example.com',to:'gracz@example.com',data:data+'\r\n.ukryta'},{secureOptions:{ca:cert}});}
      finally{server.close();}
      return {seen,mail};
    };
    const {seen,mail}=await run(false);
    assert.ok(seen.includes('plain STARTTLS'));assert.ok(!seen.some(line=>line.startsWith('plain AUTH')));assert.ok(seen.some(line=>line.startsWith('tls AUTH PLAIN')));
    assert.ok(seen.includes('tls RCPT TO:<gracz@example.com>'));assert.ok(mail.includes('\r\n..ukryta'),'a line with a dot does not end the mail');
  }finally{rmSync(folder,{recursive:true,force:true});}
});
