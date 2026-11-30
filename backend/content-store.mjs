import {statSync,realpathSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import {transaction} from './store.mjs';
import {createMediaStore} from './media-store.mjs';
const fail=(status,message)=>{throw Object.assign(new Error(message),{status});};
const copy=value=>JSON.parse(JSON.stringify(value));
const text=(value,name,min,max)=>{if(typeof value!=='string'||value.trim().length<min||value.length>max||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value))fail(400,`${name}: wpisz od ${min} do ${max} znaków.`);return value.trim();};
export function createContentStore({db,configuration,root,now=Date.now}){
  db.exec(`CREATE TABLE IF NOT EXISTS cms_content(kind TEXT PRIMARY KEY,version INTEGER NOT NULL,payload TEXT NOT NULL,updated_at INTEGER NOT NULL,updated_by TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS cms_revisions(id INTEGER PRIMARY KEY AUTOINCREMENT,kind TEXT NOT NULL,version INTEGER NOT NULL,payload TEXT NOT NULL,created_at INTEGER NOT NULL,actor TEXT NOT NULL,UNIQUE(kind,version));
    CREATE TABLE IF NOT EXISTS cms_audit(id INTEGER PRIMARY KEY AUTOINCREMENT,action TEXT NOT NULL,actor TEXT NOT NULL,nickname TEXT NOT NULL,created_at INTEGER NOT NULL,detail TEXT NOT NULL);`);
  const media=createMediaStore({db,root,now});
  const defaults={news:copy(configuration.news),faq:configuration.faq.map((item,index)=>({...copy(item),id:'faq-'+(index+1)}))};
  const supported=kind=>{if(!['news','faq'].includes(kind))fail(404,'Nie znaleziono rodzaju treści.');};
  function read(kind){supported(kind);const row=db.prepare('SELECT * FROM cms_content WHERE kind=?').get(kind);return row?{version:row.version,items:JSON.parse(row.payload),updatedAt:row.updated_at}:{version:0,items:copy(defaults[kind]),updatedAt:null};}
  function image(value){
    const name=text(value,'Grafika',1,180);
    if(!/^assets\/[a-zA-Z0-9/_ .-]+\.(png|webp|jpe?g)$/.test(name)||name.includes('..'))fail(400,'Wybierz grafikę z plików strony.');
    try{const absolute=realpathSync(resolve(root,name)),assets=realpathSync(resolve(root,'assets'));if(!absolute.startsWith(assets+sep)||!statSync(absolute).isFile())throw Error();}catch{fail(400,'Wybrana grafika nie istnieje.');}
    return name;
  }
  function validate(kind,items){
    supported(kind);if(!Array.isArray(items)||items.length>(kind==='news'?100:80))fail(400,'Lista jest za długa lub niepoprawna.');
    const ids=new Set();return items.map(item=>{
      if(!item||typeof item!=='object'||Array.isArray(item))fail(400,'Niepoprawny wpis.');
      const allowed=kind==='news'?['id','title','excerpt','category','date','published','publishAt','paragraphs','image','imageAlt','appearance','engagement']:['id','group','question','answer'];
      if(Object.keys(item).some(key=>!allowed.includes(key)))fail(400,'Wpis zawiera nieobsługiwane pole.');
      const id=text(item.id,'Identyfikator',1,100);if(!/^[a-z0-9_-]+$/.test(id)||ids.has(id))fail(400,'Identyfikatory wpisów muszą być unikalne.');ids.add(id);
      if(kind==='faq')return{id,group:text(item.group,'Dział',1,60),question:text(item.question,'Pytanie',1,200),answer:text(item.answer,'Odpowiedź',1,3000)};
      if(typeof item.published!=='boolean')fail(400,'Wybierz, czy wpis jest opublikowany.');
      const publishAt=item.publishAt??null;
      if(publishAt!==null&&(!Number.isSafeInteger(publishAt)||publishAt<1577836800000||publishAt>4133980800000))fail(400,'Wybierz poprawny termin publikacji.');
      const date=text(item.date,'Data',0,10);if(date&&(!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(Date.parse(date+'T12:00:00Z'))||new Date(date+'T12:00:00Z').toISOString().slice(0,10)!==date))fail(400,'Data musi mieć format RRRR-MM-DD.');
      if(!Array.isArray(item.paragraphs)||!item.paragraphs.length||item.paragraphs.length>100)fail(400,'Wpisz treść aktualności.');
      const paragraphs=item.paragraphs.map(p=>text(p,'Akapit',1,10000));if(paragraphs.join('\n').length>20000)fail(400,'Treść aktualności jest za długa.');
      const appearance={accent:'gold',cover:'panorama',badge:'none',featured:false},engagement={likes:true,comments:true};
      for(const [value,defaults,name]of [[item.appearance,appearance,'Wygląd'],[item.engagement,engagement,'Reakcje']])if(value!==undefined){if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(key=>!Object.hasOwn(defaults,key)))fail(400,name+': niepoprawne ustawienia.');Object.assign(defaults,value);}
      if(!['gold','emerald','blue','violet'].includes(appearance.accent)||!['panorama','compact'].includes(appearance.cover)||!['none','important','new'].includes(appearance.badge)||typeof appearance.featured!=='boolean'||typeof engagement.likes!=='boolean'||typeof engagement.comments!=='boolean')fail(400,'Wybierz poprawne ustawienia wyglądu i reakcji.');
      return{id,title:text(item.title,'Tytuł',1,160),excerpt:text(item.excerpt,'Krótki opis',0,300),category:text(item.category,'Etykieta',1,40),date,published:item.published,...(publishAt===null?{}:{publishAt}),paragraphs,image:image(item.image),imageAlt:text(item.imageAlt,'Opis grafiki',1,200),appearance,engagement};
    });
  }
  function write(kind,input,actor){
    if(!Number.isSafeInteger(input.version)||input.version<0)fail(400,'Brak wersji dokumentu. Odśwież panel.');
    const items=validate(kind,input.items);if(Buffer.byteLength(JSON.stringify(items))>400000)fail(400,'Łączna treść jest za długa.');
    return transaction(db,()=>{
      const current=read(kind);if(current.version!==input.version)fail(409,'Ktoś zapisał już nowszą wersję. Twoje zmiany zachowano w formularzu. Odśwież listę przed ponownym zapisem.');
      const version=current.version+1,time=now();
      db.prepare('INSERT INTO cms_revisions(kind,version,payload,created_at,actor) VALUES(?,?,?,?,?)').run(kind,current.version,JSON.stringify(current.items),time,actor.accountId);
      db.prepare('INSERT INTO cms_content VALUES(?,?,?,?,?) ON CONFLICT(kind) DO UPDATE SET version=excluded.version,payload=excluded.payload,updated_at=excluded.updated_at,updated_by=excluded.updated_by').run(kind,version,JSON.stringify(items),time,actor.accountId);
      db.prepare('INSERT INTO cms_audit(action,actor,nickname,created_at,detail) VALUES(?,?,?,?,?)').run(kind+'.updated',actor.accountId,actor.nickname,time,JSON.stringify({version,count:items.length,published:kind==='news'?items.filter(i=>i.published).length:null}));
      return read(kind);
    });
  }
  const publishedNews=()=>read('news').items.filter(item=>item.published!==false&&(!item.publishAt||item.publishAt<=now()));
  function publicContent(){return{news:publishedNews(),faq:read('faq').items.map(({group,question,answer})=>({group,question,answer}))};}
  function auditPage({q='',kind='',page=1,from='',to=''}={}){
    if(typeof q!=='string'||q.length>64||!['','news','faq','comments','orders'].includes(kind)||!Number.isSafeInteger(page)||page<1||page>100000)fail(400,'Niepoprawne filtry historii.');
    const where=[],values=[];
    if(q.trim()){where.push('instr(lower(nickname),lower(?))>0');values.push(q.trim());}
    if(kind){where.push(kind==='comments'?"action IN ('comments.hidden','comments.restored')":'action=?');if(kind!=='comments')values.push(kind==='orders'?'orders.hidden':kind+'.updated');}
    for(const [value,operator,end]of [[from,'>=',false],[to,'<',true]])if(value){
      if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||!Number.isFinite(Date.parse(value+'T00:00:00Z'))||new Date(value+'T00:00:00Z').toISOString().slice(0,10)!==value)fail(400,'Wpisz poprawną datę.');
      const day=end?new Date(Date.parse(value+'T12:00:00Z')+86400000).toISOString().slice(0,10):value;
      const zone=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Warsaw',timeZoneName:'longOffset'}).formatToParts(new Date(day+'T12:00:00Z')).find(p=>p.type==='timeZoneName').value.replace('GMT','');
      where.push('created_at'+operator+'?');values.push(Date.parse(day+'T00:00:00'+zone));
    }
    if(from&&to&&from>to)fail(400,'Data początkowa nie może być późniejsza niż końcowa.');
    const clause=where.length?' WHERE '+where.join(' AND '):'',total=db.prepare('SELECT count(*) AS n FROM cms_audit'+clause).get(...values).n;
    const rows=db.prepare('SELECT id,action,nickname,created_at AS createdAt,detail FROM cms_audit'+clause+' ORDER BY id DESC LIMIT 20 OFFSET ?').all(...values,(page-1)*20).map(r=>({...r,detail:JSON.parse(r.detail)}));
    return{rows,total,page,pages:Math.max(1,Math.ceil(total/20))};
  }
  function auditDetail(id){
    if(!Number.isSafeInteger(id)||id<1)fail(400,'Niepoprawny identyfikator zmiany.');
    const row=db.prepare('SELECT id,action,nickname,created_at AS createdAt,detail FROM cms_audit WHERE id=?').get(id);if(!row)fail(404,'Nie znaleziono zmiany.');
    const detail=JSON.parse(row.detail),kind=row.action.split('.')[0];
    if(kind==='orders')return{...row,detail,comparisonAvailable:true,changes:[{type:'edited',title:'Zamówienie · '+detail.player,fields:[{key:'orderId',before:detail.orderId,after:detail.orderId},{key:'listVisibility',before:'Widoczna',after:'Usunięta z listy oczekujących'}]}]};
    if(kind==='media')return{...row,detail,comparisonAvailable:true,changes:[{type:'added',title:detail.label,fields:[{key:'image',before:null,after:detail.path}]}]};
    if(kind==='comments')return{...row,detail,comparisonAvailable:true,changes:[{type:'edited',title:'Komentarz · '+detail.author+' · '+detail.title,fields:[{key:'commentVisibility',before:detail.before==='visible'?'Widoczny':'Ukryty',after:detail.after==='visible'?'Widoczny':'Ukryty'}]}]};
    supported(kind);
    const revision=version=>{const saved=db.prepare('SELECT payload FROM cms_revisions WHERE kind=? AND version=?').get(kind,version);if(saved)return JSON.parse(saved.payload);const current=read(kind);return current.version===version?current.items:null;};
    const before=revision(detail.version-1),after=revision(detail.version),changes=[];
    if(before&&after){
      const old=new Map(before.map((item,index)=>[item.id,{item,index}])),next=new Map(after.map((item,index)=>[item.id,{item,index}]));
      for(const [id,value]of next){const previous=old.get(id),title=value.item.title||value.item.question;
        if(!previous){changes.push({type:'added',title,fields:Object.entries(value.item).filter(([key])=>key!=='id').map(([key,after])=>({key,before:null,after}))});continue;}
        const fields=[];for(const key of Object.keys(value.item))if(key!=='id'&&JSON.stringify(previous.item[key])!==JSON.stringify(value.item[key]))fields.push({key,before:previous.item[key],after:value.item[key]});
        if(fields.length)changes.push({type:'edited',title,fields});
      }
      for(const [id,value]of old)if(!next.has(id))changes.push({type:'removed',title:value.item.title||value.item.question,fields:Object.entries(value.item).filter(([key])=>key!=='id').map(([key,before])=>({key,before,after:null}))});
      const commonOld=before.map(i=>i.id).filter(id=>next.has(id)),commonNew=after.map(i=>i.id).filter(id=>old.has(id));
      if(commonOld.join('|')!==commonNew.join('|'))changes.push({type:'reordered',title:'Zmieniono kolejność wpisów',fields:[]});
    }
    return{...row,detail,changes,comparisonAvailable:!!before&&!!after};
  }
  return{read,write,media,publishedNews,publicContent,auditPage,auditDetail,configuration:()=>({...configuration,...publicContent()}),revision:()=>db.prepare('SELECT kind,version FROM cms_content ORDER BY kind').all().map(r=>r.kind+':'+r.version).join('|')+'|public:'+publishedNews().map(item=>item.id).join(','),audit:()=>db.prepare('SELECT action,nickname,created_at AS createdAt,detail FROM cms_audit ORDER BY id DESC LIMIT 30').all().map(row=>({...row,detail:JSON.parse(row.detail)}))};
}
