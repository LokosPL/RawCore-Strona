import{transaction}from'./store.mjs';import{skinPng}from'./skins.mjs';import{validateSkin}from'./core-client.mjs';
const fail=(status,message)=>{throw Object.assign(new Error(message),{status});};
const postPattern=/^[a-z0-9_-]{1,100}$/,keyPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function createNewsCommunity({db,auth,content,body,send,rate,now=Date.now}){
 const posts=()=>content.read('news').items;
 const publicPosts=()=>content.publishedNews?content.publishedNews():posts().filter(p=>p.published!==false);
 const options=post=>({likes:post.engagement?.likes!==false,comments:post.engagement?.comments!==false});
 function post(id){const value=publicPosts().find(p=>p.id===id);if(!value)fail(404,'To ogłoszenie nie jest dostępne.');return value;}
 function actor(req,write=false,optional=false){try{const s=auth.session(req,write),account=auth.account(s.account_id);if(!account)fail(401,'Zaloguj się ponownie.');return{accountId:s.account_id,nickname:account.nickname};}catch(e){if(optional&&e.status===401)return null;throw e;}}
 function fields(value,allowed){if(Object.keys(value).some(k=>!allowed.includes(k)))fail(400,'Niepoprawne dane formularza.');}
 const skin=row=>validateSkin(row.texture?{texture:row.texture,model:row.model}:null);
 function publicComment(row,viewer){return{id:row.id,nickname:row.currentNickname||row.nickname,content:row.content,createdAt:row.created_at,mine:!!viewer&&row.account_id===viewer.accountId,skin:skin(row)};}
 function page(id,viewer,before){
  if(before!==null&&(!Number.isSafeInteger(before)||before<1))fail(400,'Niepoprawna strona komentarzy.');
  const rows=db.prepare(`SELECT c.*,a.nickname AS currentNickname,s.texture,s.model FROM news_comments c JOIN core_accounts a ON a.account_id=c.account_id LEFT JOIN core_skins s ON s.account_id=c.account_id WHERE c.post_id=? AND c.status='visible' AND (? IS NULL OR c.id<?) ORDER BY c.id DESC LIMIT 21`).all(id,before,before);
  const more=rows.length>20,visible=rows.slice(0,20);
  return{comments:visible.map(r=>publicComment(r,viewer)),nextCursor:more?visible.at(-1).id:null,totalComments:db.prepare("SELECT count(*) AS n FROM news_comments WHERE post_id=? AND status='visible'").get(id).n};
 }
 function summary(id,viewer){return{likesCount:db.prepare('SELECT count(*) AS n FROM news_likes WHERE post_id=?').get(id).n,liked:!!viewer&&!!db.prepare('SELECT 1 FROM news_likes WHERE post_id=? AND account_id=?').get(id,viewer.accountId)};}
 async function handle(req,res,path,method,ip){
  if(!path.startsWith('/api/news/'))return false;
  if(method==='GET'&&path==='/api/news/stats'){
   rate(ip+':news-stats',90,60000);const published=publicPosts(),ids=published.map(p=>p.id),counts=table=>new Map(ids.length?db.prepare(`SELECT post_id,count(*) AS n FROM ${table} WHERE post_id IN (${ids.map(()=>'?').join(',')})${table==='news_comments'?" AND status='visible'":''} GROUP BY post_id`).all(...ids).map(r=>[r.post_id,r.n]):[]),likes=counts('news_likes'),comments=counts('news_comments');
   send(res,200,{posts:published.map(p=>{const e=options(p);return{id:p.id,likesEnabled:e.likes,commentsEnabled:e.comments,likesCount:e.likes?likes.get(p.id)||0:null,totalComments:e.comments?comments.get(p.id)||0:null};})});return true;
  }
  if(method==='GET'&&path.startsWith('/api/news/skin/')){
   const texture=path.match(/^\/api\/news\/skin\/([a-f0-9]{32,128})\.png$/)?.[1],ids=publicPosts().map(p=>p.id);
   if(!texture||!ids.length||!db.prepare(`SELECT 1 FROM news_comments c JOIN core_skins s ON s.account_id=c.account_id WHERE c.status='visible' AND s.texture=? AND c.post_id IN (${ids.map(()=>'?').join(',')}) LIMIT 1`).get(texture,...ids))fail(404,'Główka gracza nie jest dostępna.');
   rate(ip+':news-skin',120,60000);let bytes;try{bytes=await skinPng(texture);}catch{fail(502,'Główka jest chwilowo niedostępna.');}res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff'}).end(bytes);return true;
  }
  const match=path.match(/^\/api\/news\/([a-z0-9_-]{1,100})\/community(?:\/(like|comments)(?:\/([1-9][0-9]{0,14}))?)?$/);
  if(!match)fail(404,'Nie znaleziono operacji ogłoszenia.');
  const[,id,action,commentId]=match,item=post(id),settings=options(item);
  if(method==='GET'&&!action){rate(ip+':news-read',90,60000);const viewer=actor(req,false,true),cursor=new URL(req.url,'https://www.rawcraft.pl').searchParams.get('before');send(res,200,{postId:id,likesEnabled:settings.likes,commentsEnabled:settings.comments,...summary(id,viewer),viewer:!!viewer,...page(id,viewer,cursor===null?null:Number(cursor))});}
  else if(method==='POST'&&action==='like'&&!commentId){
   actor(req,true);const input=await body(req);fields(input,['liked']);if(typeof input.liked!=='boolean')fail(400,'Niepoprawne polubienie.');const viewer=actor(req,true);rate(viewer.accountId+':news-like',30,60000);if(!options(post(id)).likes)fail(409,'Polubienia tego ogłoszenia są wyłączone.');
   transaction(db,()=>{if(input.liked)db.prepare('INSERT OR IGNORE INTO news_likes VALUES(?,?,?)').run(id,viewer.accountId,now());else db.prepare('DELETE FROM news_likes WHERE post_id=? AND account_id=?').run(id,viewer.accountId);});send(res,200,summary(id,viewer));
  }else if(method==='POST'&&action==='comments'&&!commentId){
   actor(req,true);const input=await body(req);fields(input,['content','requestKey']);const viewer=actor(req,true);rate(ip+':news-comment',12,600000);
   if(!options(post(id)).comments)fail(409,'Dodawanie komentarzy do tego ogłoszenia jest wyłączone.');
   if(typeof input.content!=='string'||!input.content.trim()||input.content.length>1000||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(input.content)||!keyPattern.test(input.requestKey||''))fail(400,'Komentarz musi zawierać od 1 do 1000 znaków.');
   const text=input.content.trim(),result=transaction(db,()=>{
    const old=db.prepare('SELECT * FROM news_comments WHERE account_id=? AND request_key=?').get(viewer.accountId,input.requestKey);
    if(old){if(old.post_id!==id||old.content!==text)fail(409,'Odśwież formularz przed wysłaniem nowego komentarza.');return{id:old.id};}
    const last=db.prepare('SELECT MAX(created_at) AS last FROM news_comments WHERE account_id=?').get(viewer.accountId).last;
    if(last!==null&&now()-last<30000)fail(429,'Poczekaj 30 sekund przed dodaniem kolejnego komentarza.');
    if(db.prepare('SELECT count(*) AS n FROM news_comments WHERE account_id=? AND created_at>?').get(viewer.accountId,now()-86400000).n>=50)fail(429,'Dzienny limit komentarzy został osiągnięty.');
    if(db.prepare('SELECT 1 FROM news_comments WHERE account_id=? AND post_id=? AND content=? AND created_at>?').get(viewer.accountId,id,text,now()-300000))fail(409,'Taki komentarz został już dodany.');
    const time=now(),row=db.prepare('INSERT INTO news_comments(post_id,account_id,nickname,content,request_key,created_at,updated_at) VALUES(?,?,?,?,?,?,?)').run(id,viewer.accountId,viewer.nickname,text,input.requestKey,time,time);return{id:Number(row.lastInsertRowid)};
   });send(res,201,{ok:true,...result});
  }else if(method==='DELETE'&&action==='comments'&&commentId){const viewer=actor(req,true),row=db.prepare('SELECT * FROM news_comments WHERE id=? AND post_id=? AND account_id=?').get(Number(commentId),id,viewer.accountId);if(!row)fail(404,'Nie znaleziono Twojego komentarza.');db.prepare("UPDATE news_comments SET status='deleted',updated_at=? WHERE id=?").run(now(),row.id);send(res,200,{ok:true});}
  else fail(405,'Ta operacja nie jest obsługiwana.');return true;
 }
 function adminList(params){
  const status=params.get('status')||'visible',id=params.get('post')||'',q=(params.get('q')||'').trim(),pageNumber=Number(params.get('page')||1);
  if(!['all','visible','hidden','deleted'].includes(status)||id&&!postPattern.test(id)||q.length>100||!Number.isSafeInteger(pageNumber)||pageNumber<1||pageNumber>5000)fail(400,'Niepoprawne filtry komentarzy.');
  const where=[],values=[];if(status!=='all'){where.push('c.status=?');values.push(status);}if(id){where.push('c.post_id=?');values.push(id);}if(q){where.push('(instr(lower(c.nickname),lower(?))>0 OR instr(lower(c.content),lower(?))>0)');values.push(q,q);}
  const clause=where.length?' WHERE '+where.join(' AND '):'',total=db.prepare('SELECT count(*) AS n FROM news_comments c'+clause).get(...values).n,allPosts=posts();
  const rows=db.prepare('SELECT c.id,c.post_id AS postId,c.nickname,c.content,c.status,c.created_at AS createdAt FROM news_comments c'+clause+' ORDER BY c.id DESC LIMIT 20 OFFSET ?').all(...values,(pageNumber-1)*20).map(row=>({...row,title:allPosts.find(p=>p.id===row.postId)?.title||'Usunięte ogłoszenie'}));
  return{rows,total,page:pageNumber,pages:Math.max(1,Math.ceil(total/20)),posts:allPosts.map(p=>({id:p.id,title:p.title}))};
 }
 function moderate(id,input,admin){
  if(typeof input.visible!=='boolean'||Object.keys(input).some(k=>k!=='visible'))fail(400,'Niepoprawna zmiana widoczności.');
  return transaction(db,()=>{const row=db.prepare('SELECT * FROM news_comments WHERE id=?').get(id);if(!row)fail(404,'Nie znaleziono komentarza.');if(row.status==='deleted')fail(409,'Autor usunął ten komentarz.');const status=input.visible?'visible':'hidden';if(row.status!==status){const time=now();db.prepare('UPDATE news_comments SET status=?,updated_at=? WHERE id=?').run(status,time,id);db.prepare('INSERT INTO cms_audit(action,actor,nickname,created_at,detail) VALUES(?,?,?,?,?)').run('comments.'+(input.visible?'restored':'hidden'),admin.accountId,admin.nickname,time,JSON.stringify({commentId:id,postId:row.post_id,title:posts().find(p=>p.id===row.post_id)?.title||'Usunięte ogłoszenie',author:row.nickname,before:row.status,after:status}));}return{ok:true};});
 }
 return{handle,adminList,moderate};
}
