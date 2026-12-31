import net from 'node:net';
import tls from 'node:tls';
import {hostname} from 'node:os';

/**
 * Potwierdzenie doładowania na e-mail: umowa na trwałym nośniku razem z oświadczeniami kupującego i regulaminem, który zaakceptował
 * (art. 15, 21 i 38 ustawy o prawach konsumenta). Bez niego kupujący zachowuje 14 dni na odstąpienie od umowy.
 * Wiadomość wychodzi dopiero po potwierdzonej wpłacie, dokładnie raz; nieudana wysyłka jest ponawiana.
 */
const address=/^[-A-Za-z0-9.!#$%&'*+/=?^_`{|}~]+@[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?\.[A-Za-z]{2,63}$/;
const TRIES=12,UNPAID=30*86400000;
const money=grosze=>(grosze/100).toFixed(2).replace('.',',')+' zł';
const when=time=>new Date(time).toLocaleString('pl-PL',{timeZone:'Europe/Warsaw',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
const base64=text=>Buffer.from(text,'utf8').toString('base64').replace(/.{76}/g,'$&\r\n');
/** Nagłówek z polskimi znakami; każdy kawałek mieści się w limicie 75 znaków. */
export function header(text){
  const words=[];let part='';
  for(const letter of text){if(Buffer.byteLength(part+letter)>42){words.push(part);part='';}part+=letter;}
  return [...words,part].map(piece=>'=?UTF-8?B?'+Buffer.from(piece,'utf8').toString('base64')+'?=').join('\r\n ');
}
/** Dane sprzedawcy stoją na początku regulaminu, więc potwierdzenie nigdy nie poda innych. */
export function seller(terms){
  const line=name=>(terms.match(new RegExp('^'+name+':\\s*(.+)$','m'))||[])[1]?.trim()||'';
  return [line('USŁUGODAWCA'),line('ADRES'),line('KONTAKT')].filter(Boolean);
}
export function confirmation(order,consent){
  return [
    'Cześć '+order.nickname+'!','',
    'Dziękujemy za doładowanie portfela na RawCraft.pl. To potwierdzenie zawarcia umowy, zachowaj je.','',
    'Zamówienie: '+order.id,
    'Złożone: '+when(order.created_at),
    ...(order.paid_at?['Zapłacone: '+when(order.paid_at)]:[]),
    'Nick w Minecraft: '+order.nickname,
    'Co kupujesz: jednorazowe doładowanie portfela na serwerze Minecraft rawcraft.pl',
    'Cena całkowita: '+money(order.amount),
    ...(order.bonus>0?['Stały bonus: '+money(order.bonus)]:[]),
    'Na portfel trafia: '+money(order.total)+' (promocję, jeśli trwa, serwer dolicza dodatkowo)',
    'Dostarczenie: automatycznie na portfel gracza, zaraz po potwierdzeniu wpłaty',
    ...(order.test_mode===1?['To zamówienie testowe. Nie pobrano prawdziwych pieniędzy.']:[]),'',
    'SPRZEDAWCA',...seller(consent.terms_text),'',
    'TWOJE OŚWIADCZENIA ('+when(consent.accepted_at)+')','1. '+consent.documents_copy,'2. '+consent.immediate_copy,'',
    'CO TO ZNACZY',
    'Doładowanie dostarczamy od razu, bo o to prosisz. Gdy cała kwota jest już na portfelu, nie przysługuje prawo odstąpienia od umowy (art. 38 ust. 1 ustawy z dnia 30 maja 2014 r. o prawach konsumenta). Zwrot pieniędzy jest możliwy tylko w przypadkach opisanych w § 9 regulaminu.','',
    'COŚ NIE DZIAŁA?',
    'Odpisz na tę wiadomość albo napisz na rawcraft@gmail.com i podaj numer zamówienia. Na reklamację odpowiadamy w ciągu 14 dni.','',
    'W załączniku jest regulamin w wersji, którą zaakceptowałeś przy zakupie ('+consent.document_version+').','',
    'Ekipa RawCraft'
  ].join('\r\n');
}
export function message({from,to,subject,text,attachment,id,date}){
  const edge='rawcraft-'+id.replace(/[^A-Za-z0-9-]/g,'');
  return [
    'From: '+header('RawCraft')+' <'+from+'>','To: <'+to+'>','Subject: '+header(subject),'Date: '+new Date(date).toUTCString().replace('GMT','+0000'),
    'Message-ID: <'+id+'@'+from.split('@')[1]+'>','MIME-Version: 1.0','Auto-Submitted: auto-generated','Content-Type: multipart/mixed; boundary="'+edge+'"','',
    '--'+edge,'Content-Type: text/plain; charset=utf-8','Content-Transfer-Encoding: base64','',base64(text),
    '--'+edge,'Content-Type: text/plain; charset=utf-8; name="'+attachment.name+'"','Content-Transfer-Encoding: base64','Content-Disposition: attachment; filename="'+attachment.name+'"','',base64(attachment.text),
    '--'+edge+'--',''
  ].join('\r\n');
}

/** Jedna wiadomość przez SMTP. Hasło idzie wyłącznie szyfrowanym połączeniem: TLS od razu (port 465) albo STARTTLS. */
export async function smtpSend(settings,{from,to,data},{timeout=15000,secureOptions={}}={}){
  let socket,buffer='',waiting=null,failure=null;
  const listen=next=>{
    socket=next;socket.setEncoding('utf8');socket.setTimeout(timeout,()=>socket.destroy(Error('Serwer poczty nie odpowiada.')));
    socket.on('data',chunk=>{buffer+=chunk;if(buffer.length>65536)socket.destroy(Error('Zbyt długa odpowiedź serwera poczty.'));check();});
    socket.on('error',error=>{failure=error;check();});socket.on('close',()=>{failure??=Error('Serwer poczty zakończył połączenie.');check();});
  };
  const check=()=>{
    if(!waiting)return;const lines=buffer.split('\r\n'),end=lines.findIndex((line,index)=>index<lines.length-1&&/^\d{3}(?: |$)/.test(line));
    if(end>=0){const reply=lines.slice(0,end+1);buffer=lines.slice(end+1).join('\r\n');const {resolve}=waiting;waiting=null;resolve(reply);}
    else if(failure){const {reject}=waiting;waiting=null;reject(failure);}
  };
  const reply=()=>new Promise((resolve,reject)=>{waiting={resolve,reject};check();});
  // Odpowiedź serwera nie trafia do błędu w całości: mogłaby powtórzyć dane logowania.
  const expect=async(...codes)=>{const lines=await reply(),code=Number(lines.at(-1).slice(0,3));if(!codes.includes(code))throw Error('Serwer poczty odpowiedział kodem '+code+'.');return lines;};
  const command=async(line,...codes)=>{socket.write(line+'\r\n');return expect(...codes);};
  const secure=()=>new Promise((resolve,reject)=>{
    const plain=socket;plain.removeAllListeners('data');plain.removeAllListeners('error');plain.removeAllListeners('close');plain.setTimeout(0);
    const next=tls.connect({...secureOptions,socket:plain,servername:settings.host},()=>resolve());next.once('error',reject);listen(next);
  });
  const direct=settings.port===465,name=/^[A-Za-z0-9.-]+$/.test(hostname())?hostname():'rawcraft.pl';
  listen(direct?tls.connect({...secureOptions,host:settings.host,port:settings.port,servername:settings.host}):net.connect({host:settings.host,port:settings.port}));
  try{
    await expect(220);let abilities=await command('EHLO '+name,250);
    if(!direct){if(!abilities.some(line=>/^\d{3}[ -]STARTTLS$/i.test(line)))throw Error('Serwer poczty nie obsługuje szyfrowania.');await command('STARTTLS',220);buffer='';await secure();abilities=await command('EHLO '+name,250);}
    await command('AUTH PLAIN '+Buffer.from('\0'+settings.user+'\0'+settings.password,'utf8').toString('base64'),235);
    await command('MAIL FROM:<'+from+'>',250);await command('RCPT TO:<'+to+'>',250,251);await command('DATA',354);
    socket.write(data.replace(/\r\n\./g,'\r\n..')+'\r\n.\r\n');await expect(250);
    socket.write('QUIT\r\n');
  }finally{socket.end();setTimeout(()=>socket.destroy(),1000).unref();}
}

export function mailSettings(env){
  const host=(env.SMTP_HOST||'').trim(),user=(env.SMTP_USER||'').trim(),password=env.SMTP_PASSWORD||'',from=(env.SMTP_FROM||user).trim(),port=Number(env.SMTP_PORT||465);
  if(!host&&!user&&!password)return null;
  if(!/^[A-Za-z0-9.-]+$/.test(host)||!user||/[\r\n\0]/.test(user+password)||!password||!address.test(from)||!Number.isInteger(port)||port<1||port>65535)
    throw Error('Poczta: uzupełnij SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD i SMTP_FROM w pliku .env.');
  return {host,port,user,password,from};
}

export function createTopupMail({db,env,now=Date.now,sender=smtpSend,log=console}){
  db.exec(`CREATE TABLE IF NOT EXISTS topup_confirmations (
    order_id TEXT PRIMARY KEY, email TEXT NOT NULL, created_at INTEGER NOT NULL, sent_at INTEGER, attempts INTEGER NOT NULL DEFAULT 0,
    retry_at INTEGER NOT NULL DEFAULT 0, FOREIGN KEY(order_id) REFERENCES core_topup_orders(id))`);
  let settings=null;try{settings=mailSettings(env);}catch(error){log.error(error.message);}
  if(!settings&&env.PAYMENTS_ENABLED==='true')log.warn('Potwierdzenia doładowań nie są wysyłane: brak ustawień SMTP_* w pliku .env. Kupujący zachowują wtedy 14 dni na odstąpienie od umowy.');
  let running=null,problem=false;
  /** W tej samej transakcji co zamówienie. */
  function enqueue(id,email){if(email&&address.test(email))db.prepare('INSERT OR IGNORE INTO topup_confirmations(order_id,email,created_at) VALUES(?,?,?)').run(id,email,now());}
  async function send(){
    // Adres z zamówienia, za które nikt nie zapłacił, nie jest do niczego potrzebny.
    db.prepare("DELETE FROM topup_confirmations WHERE sent_at IS NULL AND created_at<? AND order_id IN (SELECT id FROM core_topup_orders WHERE status NOT IN ('paid','fulfilled'))").run(now()-UNPAID);
    if(!settings)return;
    const rows=db.prepare(`SELECT o.*,m.email,m.attempts AS mail_attempts FROM topup_confirmations m JOIN core_topup_orders o ON o.id=m.order_id
      WHERE m.sent_at IS NULL AND m.attempts<? AND m.retry_at<=? AND o.status IN ('paid','fulfilled') ORDER BY o.paid_at LIMIT 5`).all(TRIES,now());
    for(const order of rows){
      const consent=db.prepare('SELECT * FROM core_topup_consents WHERE order_id=?').get(order.id);if(!consent)continue;
      db.prepare('UPDATE topup_confirmations SET attempts=attempts+1,retry_at=? WHERE order_id=?').run(now()+Math.min(6*3600000,60000*2**order.mail_attempts),order.id);
      try{
        await sender(settings,{from:settings.from,to:order.email,data:message({from:settings.from,to:order.email,id:order.id,date:now(),subject:'Potwierdzenie doładowania '+money(order.amount)+' • RawCraft',
          text:confirmation(order,consent),attachment:{name:'regulamin-rawcraft.txt',text:'\ufeff'+consent.terms_text.replace(/\r?\n/g,'\r\n')}})});
        db.prepare('UPDATE topup_confirmations SET sent_at=? WHERE order_id=?').run(now(),order.id);problem=false;
      }catch(error){problem=true;log.error('Potwierdzenie doładowania '+order.id+' nie zostało wysłane (próba '+(order.mail_attempts+1)+' z '+TRIES+'): '+error.message);}
    }
  }
  function deliver(){if(!running)running=send().finally(()=>{running=null;});return running;}
  /** Dla panelu administracji. */
  function state(){
    const waiting=db.prepare("SELECT COUNT(*) AS n FROM topup_confirmations m JOIN core_topup_orders o ON o.id=m.order_id WHERE m.sent_at IS NULL AND o.status IN ('paid','fulfilled')").get().n;
    return {status:!settings?'off':problem?'problem':'ready',waiting,sent:db.prepare('SELECT COUNT(*) AS n FROM topup_confirmations WHERE sent_at IS NOT NULL').get().n};
  }
  return {enqueue,deliver,state};
}
