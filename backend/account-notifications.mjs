import {transaction} from './store.mjs';
import {createEventReminders} from './event-reminders.mjs';
const fail=(status,message)=>{throw Object.assign(Error(message),{status});};
const RETENTION=30*86400000,LIMIT=50;
export function createAccountNotifications({db,auth,content,body,send,rate,now=Date.now,events}){
 const reminders=createEventReminders({db,auth,events,body,send,rate,now});
 function rows(accountId){
  reminders.sync();
  const time=now(),cutoff=time-RETENTION,posts=content.publishedNews(),result=[];
  // Tylko opublikowane wpisy: szkice i przyszłe terminy nigdy nie trafiają do skrzynki.
  transaction(db,()=>{const insert=db.prepare('INSERT OR IGNORE INTO notification_publications VALUES(?,?)');for(const p of posts)insert.run(p.id,p.publishAt||time);});
  const seen=new Map(db.prepare('SELECT notification_key,read_at FROM account_notification_reads WHERE account_id=?').all(accountId).map(r=>[r.notification_key,r.read_at]));
  const dismissed=new Set(db.prepare('SELECT notification_key FROM account_notification_dismissals WHERE account_id=?').all(accountId).map(r=>r.notification_key));
  const publications=new Map(db.prepare('SELECT post_id,published_at FROM notification_publications WHERE published_at>=?').all(cutoff).map(r=>[r.post_id,r.published_at]));
  for(const p of posts){const at=publications.get(p.id);if(at!==undefined)result.push({id:'news:'+p.id,type:'news',title:'Nowe ogłoszenie',text:p.title,createdAt:at,postId:p.id});}
  for(const o of db.prepare("SELECT id,amount,bonus,total,fulfilled_at FROM core_topup_orders WHERE account_id=? AND status='fulfilled' AND fulfilled_at>=? ORDER BY fulfilled_at DESC,id DESC LIMIT 50").all(accountId,cutoff)){
   result.push({id:'order:'+o.id,type:'delivery',title:'Doładowanie dostarczone',text:'Środki są już w Twoim portfelu na serwerze.',createdAt:o.fulfilled_at,orderId:o.id,amountGrosze:o.total});
  }
  const allowed=posts.filter(p=>p.engagement?.comments!==false).map(p=>p.id);
  if(allowed.length){
   const comments=db.prepare(`SELECT c.id,c.post_id,c.content,c.created_at,a.nickname FROM news_comments c JOIN core_accounts a ON a.account_id=c.account_id AND a.retired_at IS NULL WHERE c.status='visible' AND c.account_id<>? AND c.created_at>=? AND c.post_id IN (${allowed.map(()=>'?').join(',')}) AND EXISTS(SELECT 1 FROM news_comments mine WHERE mine.account_id=? AND mine.post_id=c.post_id AND mine.status='visible' AND mine.id<c.id) ORDER BY c.id DESC LIMIT 50`).all(accountId,cutoff,...allowed,accountId);
   for(const c of comments)result.push({id:'comment:'+c.id,type:'comment',title:c.nickname+' komentuje dyskusję',text:c.content.slice(0,160),createdAt:c.created_at,postId:c.post_id,commentId:c.id});
  }
  for(const e of db.prepare('SELECT * FROM account_event_notifications WHERE account_id=? AND created_at>=?').all(accountId,cutoff))result.push({id:e.notification_key,type:'event',title:'Wydarzenie rozpoczęte',text:e.title,createdAt:e.created_at,eventId:e.event_id,startsAt:e.starts_at,endsAt:e.ends_at});
  return result.filter(r=>!dismissed.has(r.id)).sort((a,b)=>b.createdAt-a.createdAt||a.id.localeCompare(b.id)).slice(0,LIMIT).map(r=>({...r,read:seen.has(r.id)}));
 }
 async function handle(req,res,path,method){
  if(await reminders.handle(req,res,path,method))return true;
  if(!path.startsWith('/api/me/notifications'))return false;
  if(!['/api/me/notifications','/api/me/notifications/read','/api/me/notifications/delete'].includes(path))fail(404,'Nie znaleziono powiadomienia.');
  if(path==='/api/me/notifications'&&method==='GET'){
   const s=auth.session(req);rate(s.account_id+':notifications',90,60000);const items=rows(s.account_id);
   send(res,200,{items,unread:items.filter(r=>!r.read).length,retentionDays:30,serverTime:now()});return true;
  }
  if(['/api/me/notifications/read','/api/me/notifications/delete'].includes(path)&&method==='POST'){
   auth.session(req,true);const input=await body(req),s=auth.session(req,true);rate(s.account_id+':notifications-read',60,60000);
   if(Object.keys(input).some(k=>k!=='ids')||!Array.isArray(input.ids)||input.ids.length>LIMIT||input.ids.some(id=>typeof id!=='string'||id.length>120))fail(400,'Niepoprawna lista powiadomień.');
   const visible=new Set(rows(s.account_id).map(r=>r.id));
   const deleting=path.endsWith('/delete'),already=db.prepare('SELECT 1 FROM account_notification_dismissals WHERE account_id=? AND notification_key=?');
   if(input.ids.some(id=>!visible.has(id)&&!(deleting&&already.get(s.account_id,id))))fail(404,'Powiadomienie nie jest już dostępne.');
   transaction(db,()=>{const insert=db.prepare(deleting?'INSERT OR IGNORE INTO account_notification_dismissals VALUES(?,?,?)':'INSERT OR IGNORE INTO account_notification_reads VALUES(?,?,?)');for(const id of new Set(input.ids))insert.run(s.account_id,id,now());});
   const items=rows(s.account_id);send(res,200,{ok:true,unread:items.filter(r=>!r.read).length});return true;
  }
  fail(405,'Ta operacja nie jest obsługiwana.');
 }
 return {handle,syncEvents:reminders.sync};
}
