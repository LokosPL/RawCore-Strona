import {createHash} from 'node:crypto';
import {transaction} from './store.mjs';
const fail=(status,message)=>{throw Object.assign(Error(message),{status});};
const retention=30*86400000;
const key=item=>createHash('sha256').update(JSON.stringify([item.type,item.startsAt,item.endsAt,!!item.seasonal])).digest('hex');
const matches=(row,item)=>row.event_type===item.type&&row.seasonal===Number(!!item.seasonal)&&(row.event_id===item.id||Math.abs(row.starts_at-item.startsAt)<=120000&&Math.abs(row.ends_at-item.endsAt)<=120000);
export function createEventReminders({db,auth,events,body,send,rate,now=Date.now}){
 const feed=()=>events?.()||{status:'unavailable',items:[]};
 function sync(){
  const data=feed(),time=now();if(data.status!=='live')return;
  transaction(db,()=>{
   db.prepare('DELETE FROM account_event_reminders WHERE ends_at<?').run(time-retention);
   db.prepare('DELETE FROM account_event_notifications WHERE created_at<?').run(time-retention);
   const upcoming=db.prepare('UPDATE account_event_reminders SET starts_at=?,ends_at=?,title=? WHERE event_id=? AND event_type=? AND seasonal=? AND notified_at IS NULL');
   for(const item of data.items)if(item.status!=='active')upcoming.run(item.startsAt,item.endsAt,item.title,item.id,item.type,Number(!!item.seasonal));
   const rows=db.prepare('SELECT r.* FROM account_event_reminders r JOIN core_accounts a ON a.account_id=r.account_id WHERE r.notified_at IS NULL AND a.retired_at IS NULL AND r.ends_at>?').all(time-120000);
   const insert=db.prepare('INSERT OR IGNORE INTO account_event_notifications(account_id,notification_key,event_id,title,starts_at,ends_at,created_at) VALUES(?,?,?,?,?,?,?)');
   const done=db.prepare('UPDATE account_event_reminders SET notified_at=? WHERE account_id=? AND event_key=?');
   for(const item of data.items){
    // Sam termin ani nieaktualna kopia planu nie potwierdzają rozpoczęcia wydarzenia.
    if(item.status!=='active'||item.startsAt>time||item.endsAt<=time)continue;
    for(const row of rows)if(matches(row,item)){
     insert.run(row.account_id,'event:'+key(item),item.id,item.title,item.startsAt,item.endsAt,item.startsAt);
     done.run(time,row.account_id,row.event_key);
    }
   }
  });
 }
 function state(accountId){const data=feed(),rows=db.prepare('SELECT * FROM account_event_reminders WHERE account_id=?').all(accountId);return {items:data.items.map(item=>({eventId:item.id,enabled:rows.some(row=>matches(row,item))}))};}
 async function handle(req,res,path,method){
  if(path!=='/api/me/event-reminders')return false;
  if(method==='GET'){const s=auth.session(req);rate(s.account_id+':event-reminders',90,60000);sync();send(res,200,state(s.account_id));return true;}
  if(method!=='POST')fail(405,'Ta operacja nie jest obsługiwana.');
  auth.session(req,true);const input=await body(req),s=auth.session(req,true);rate(s.account_id+':event-reminder-write',40,60000);
  if(Object.keys(input).some(k=>!['eventId','enabled'].includes(k))||typeof input.eventId!=='string'||input.eventId.length>100||typeof input.enabled!=='boolean')fail(400,'Niepoprawne ustawienie powiadomienia.');
  const data=feed(),item=data.items.find(i=>i.id===input.eventId),rows=db.prepare('SELECT * FROM account_event_reminders WHERE account_id=?').all(s.account_id);
  const existing=rows.filter(row=>item?matches(row,item):row.event_id===input.eventId);
  if(input.enabled){
   if(data.status!=='live')fail(503,'Poczekaj na aktualny plan wydarzeń z serwera.');
   if(!item||item.endsAt<=now())fail(404,'To wydarzenie nie jest już dostępne.');
   if(!existing.length&&rows.length>=64)fail(409,'Wyłącz wcześniejsze przypomnienia, aby dodać kolejne.');
   if(!existing.length)db.prepare('INSERT INTO account_event_reminders VALUES(?,?,?,?,?,?,?,?,?,NULL)').run(s.account_id,key(item),item.id,item.type,item.title,item.startsAt,item.endsAt,Number(!!item.seasonal),now());
  }else{
   if(!item&&!existing.length)fail(404,'Nie znaleziono wydarzenia.');
   const remove=db.prepare('DELETE FROM account_event_reminders WHERE account_id=? AND event_key=?');transaction(db,()=>{for(const row of existing)remove.run(s.account_id,row.event_key);});
  }
  sync();send(res,200,{ok:true,...state(s.account_id)});return true;
 }
 return{handle,sync};
}
