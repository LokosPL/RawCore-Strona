import {orderVisibilitySql,removePendingOrder,PENDING_RETENTION_MS} from './order-history.mjs';
const fail=(status,message)=>{throw Object.assign(new Error(message),{status});};
const statuses=new Set(['creating','pending','verification','paid','fulfilled','cancelled']);
export function createAdminApi({db,auth,content,env,bridge,paymentReady,paymentChecks=()=>[],send,rate,now,assets=[],newsCommunity=null,mailState=()=>null}){
  const stats=()=>db.prepare(`SELECT COUNT(*) AS orders,COALESCE(SUM(CASE WHEN status IN ('paid','fulfilled') THEN amount ELSE 0 END),0) AS paidGrosze,SUM(CASE WHEN status='paid' THEN 1 ELSE 0 END) AS delivering,SUM(CASE WHEN status='fulfilled' THEN 1 ELSE 0 END) AS delivered FROM core_topup_orders WHERE test_mode=0`).get();
  function health(){const events=bridge?.events?.();return{minecraft:!!bridge?.available,login:!!auth?.enabled,payments:!!paymentReady(),paymentMode:env.PAYBYLINK_MODE==='live'?'live':env.PAYBYLINK_MODE==='test'?'test':'disabled',events:events?.status||'unavailable',mail:mailState()||{status:'off',waiting:0,sent:0},checkedAt:now()};}
  async function readBody(req,allowed=['version','items'],limit=524288){
    if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))fail(415,'Wymagany format JSON.');
    const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>limit)fail(413,'Treść jest za duża.');chunks.push(chunk);}
    let data;try{data=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{fail(400,'Niepoprawne dane formularza.');}
    if(!data||typeof data!=='object'||Array.isArray(data)||Object.keys(data).some(key=>!allowed.includes(key)))fail(400,'Niepoprawne dane formularza.');return data;
  }
  async function handle(req,res,path,method,ip){
    if(!path.startsWith('/api/admin/'))return false;
    rate(ip+':admin',90,60000);
    if(!auth||env.CORE_LOGIN_OWNER!=='discord')fail(403,'Panel wymaga połączenia konta przez Discord i Minecraft.');
    const actor=await auth.authorizeAdmin(req,method!=='GET');
    if(method==='GET'&&path==='/api/admin/session')send(res,200,{player:{nickname:actor.nickname,role:actor.role},csrf:actor.csrf,sessionExpiresAt:actor.expiresAt});
    else if(method==='GET'&&path==='/api/admin/overview')send(res,200,{stats:stats(),health:health(),audit:content.audit(),content:{news:content.read('news').items.length,faq:content.read('faq').items.length}});
    else if(method==='GET'&&path==='/api/admin/content')send(res,200,{news:content.read('news'),faq:content.read('faq'),assets:content.media.list(assets).map(item=>item.path),media:content.media.list(assets)});
    else if(method==='GET'&&path==='/api/admin/media')send(res,200,{items:content.media.list(assets)});
    else if(method==='POST'&&path==='/api/admin/media'){
      rate(actor.accountId+':media-upload',12,600000);const input=await readBody(req,['label','data'],2850000),current=await auth.authorizeAdmin(req,true);send(res,201,{...content.media.upload(input,current),items:content.media.list(assets)});
    }
    else if(method==='GET'&&path==='/api/admin/diagnostics'){
      const events=bridge?.events?.(),rankings=bridge?.rankings?.();
      send(res,200,{checkedAt:now(),health:health(),bridge:bridge?.diagnostics?.()||{connected:!!bridge?.available,lastSeenAt:null,ready:!!bridge?.available,capabilities:{ownerIdentity:!!bridge?.ownerIdentity,walletTopups:!!bridge?.walletTopups}},checks:paymentChecks(),feeds:[{name:'Wydarzenia',status:events?.status||'unavailable',observedAt:events?.observedAt||null},{name:'Ranking wydatków',status:rankings?.status||'unavailable',observedAt:rankings?.observedAt||null,count:rankings?.categories?.find(c=>c.id==='wydatki')?.entries.length??0}],runtime:{node:process.version,uptimeSeconds:Math.floor(process.uptime())},delivery:db.prepare("SELECT count(*) AS waiting,MIN(paid_at) AS oldestPaidAt,MAX(attempts) AS maxAttempts FROM core_topup_orders WHERE status='paid' AND test_mode=0").get()});
    }
    else if(method==='GET'&&path==='/api/admin/comments'&&newsCommunity)send(res,200,newsCommunity.adminList(new URL(req.url,'https://www.rawcraft.pl').searchParams));
    else if(method==='POST'&&/^\/api\/admin\/comments\/[1-9][0-9]{0,14}$/.test(path)&&newsCommunity){const input=await readBody(req,['visible']),current=await auth.authorizeAdmin(req,true);send(res,200,newsCommunity.moderate(Number(path.split('/').pop()),input,current));}
    else if(method==='GET'&&path==='/api/admin/audit'){
      const p=new URL(req.url,'https://www.rawcraft.pl').searchParams;
      send(res,200,content.auditPage({q:p.get('q')||'',kind:p.get('kind')||'',page:Number(p.get('page')||1),from:p.get('from')||'',to:p.get('to')||''}));
    }else if(method==='GET'&&/^\/api\/admin\/audit\/[1-9][0-9]{0,14}$/.test(path))send(res,200,content.auditDetail(Number(path.split('/').pop())));
    else if(method==='POST'&&/^\/api\/admin\/content\/(news|faq)$/.test(path)){
      rate(ip+':admin-write',30,60000);const data=await readBody(req),current=await auth.authorizeAdmin(req,true);send(res,200,content.write(path.split('/').pop(),data,current));
    }else if(method==='GET'&&path==='/api/admin/orders'){
      const params=new URL(req.url,'https://www.rawcraft.pl').searchParams,status=params.get('status')||'',mode=params.get('mode')||'live',query=(params.get('q')||'').trim(),page=Number(params.get('page')||1);
      if(status&&!statuses.has(status)||!['all','live','test'].includes(mode)||query.length>100||!Number.isSafeInteger(page)||page<1||page>5000)fail(400,'Niepoprawne filtry płatności.');
      const clauses=[orderVisibilitySql()],values=[now()-PENDING_RETENTION_MS];if(status){clauses.push('status=?');values.push(status);}if(mode!=='all'){clauses.push('test_mode=?');values.push(mode==='test'?1:0);}if(query){clauses.push('(instr(lower(nickname),lower(?))>0 OR id=?)');values.push(query,query);}
      const where=clauses.length?' WHERE '+clauses.join(' AND '):'',total=db.prepare('SELECT COUNT(*) AS n FROM core_topup_orders'+where).get(...values).n;
      const orders=db.prepare('SELECT id,nickname,amount AS amountGrosze,bonus AS bonusGrosze,total AS totalGrosze,status,test_mode AS test,created_at AS createdAt,paid_at AS paidAt,fulfilled_at AS fulfilledAt,CASE WHEN EXISTS(SELECT 1 FROM guest_checkout_orders g WHERE g.order_id=core_topup_orders.id) THEN \'nickname\' ELSE \'account\' END AS checkoutSource FROM core_topup_orders'+where+' ORDER BY created_at DESC,id DESC LIMIT 20 OFFSET ?').all(...values,(page-1)*20).map(row=>({...row,test:row.test===1}));
      send(res,200,{orders,total,page,pages:Math.max(1,Math.ceil(total/20))});
    }else if(method==='POST'&&/^\/api\/admin\/orders\/[0-9a-f-]{36}\/remove$/.test(path)){
      rate(actor.accountId+':remove-pending',30,60000);await readBody(req,[]);const current=await auth.authorizeAdmin(req,true);send(res,200,removePendingOrder(db,path.split('/')[4],current,now()));
    }else if(method==='GET'&&/^\/api\/admin\/orders\/[0-9a-f-]{36}$/.test(path)){
      const row=db.prepare('SELECT o.id,o.nickname,o.uuid,CASE WHEN EXISTS(SELECT 1 FROM guest_checkout_orders g WHERE g.order_id=o.id) THEN \'nickname\' ELSE \'account\' END AS checkoutSource,o.amount AS amountGrosze,o.bonus AS bonusGrosze,o.total AS totalGrosze,o.status,o.test_mode AS test,o.created_at AS createdAt,o.paid_at AS paidAt,o.fulfilled_at AS fulfilledAt,o.transaction_id AS transactionId,o.attempts,c.document_version AS documentVersion,c.accepted_at AS acceptedAt FROM core_topup_orders o LEFT JOIN core_topup_consents c ON c.order_id=o.id WHERE o.id=?').get(path.split('/').pop());
      if(!row)fail(404,'Nie znaleziono płatności.');send(res,200,{order:{...row,test:row.test===1}});
    }else fail(404,'Nie znaleziono operacji panelu.');
    return true;
  }
  return{handle};
}
