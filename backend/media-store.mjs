import {mkdirSync,realpathSync,statSync,writeFileSync,unlinkSync,existsSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {transaction} from './store.mjs';
const fail=(status,message)=>{throw Object.assign(Error(message),{status});};
const titles={'kafelek-aktualnosci-v1.webp':'Tablica ogłoszeń','kafelek-wydarzenia-v1.webp':'Wydarzenia i turnieje','podstrona-sklep-v1.webp':'Skarbiec i sklep','podstrona-regulamin-v1.webp':'Biblioteka i regulamin','podstrona-faq-v1.webp':'Poradnik gracza','podstrona-kontakt-v1.webp':'Kontakt z administracją','ogloszenie-ghasty-v1.webp':'Ghastusie i podniebne przygody','ogloszenie-wydarzenia-v1.webp':'Wydarzenia i turnieje','ogloszenie-techniczne-v1.webp':'Prace techniczne i poprawki','ogloszenie-nowy-sezon-v1.webp':'Nowy sezon i odkrywanie świata','ogloszenie-spolecznosc-v1.webp':'Społeczność i NPC'};
// Uploads are re-encoded by the editor; the server accepts only bounded WebP containers.
export function webpSize(bytes){
 if(bytes.length<30||bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP'||bytes.readUInt32LE(4)+8!==bytes.length)fail(400,'Niepoprawna grafika WebP.');
 let size=null,image=false;
 for(let p=12;p+8<=bytes.length;){const type=bytes.toString('ascii',p,p+4),length=bytes.readUInt32LE(p+4),start=p+8,end=start+length;if(end>bytes.length)fail(400,'Grafika jest niekompletna.');
  if(type==='ANIM'||type==='ANMF')fail(400,'Wybierz nieruchomą grafikę.');
  if(type==='VP8X'&&length>=10){if(bytes[start]&2)fail(400,'Wybierz nieruchomą grafikę.');size={width:bytes.readUIntLE(start+4,3)+1,height:bytes.readUIntLE(start+7,3)+1};}
  if(type==='VP8 '&&length>=10){if(bytes.toString('hex',start+3,start+6)!=='9d012a')fail(400,'Niepoprawna grafika.');size??={width:bytes.readUInt16LE(start+6)&16383,height:bytes.readUInt16LE(start+8)&16383};image=true;}
  if(type==='VP8L'&&length>=5&&bytes[start]===47){const n=bytes.readUInt32LE(start+1);size??={width:(n&16383)+1,height:((n>>>14)&16383)+1};image=true;}
  p=end+(length%2);if(p>bytes.length)fail(400,'Niepoprawna grafika.');
 }
 if(!size||!image||size.width<32||size.height<32||size.width>4096||size.height>4096||size.width*size.height>12000000)fail(400,'Grafika musi mieć od 32 do 4096 pikseli i maksymalnie 12 megapikseli.');return size;
}
export function createMediaStore({db,root,now=Date.now}){
 db.exec('CREATE TABLE IF NOT EXISTS cms_media(path TEXT PRIMARY KEY,label TEXT NOT NULL,width INTEGER NOT NULL,height INTEGER NOT NULL,bytes INTEGER NOT NULL,created_at INTEGER NOT NULL,actor TEXT NOT NULL)');
 function list(builtins=[]){const uploaded=db.prepare('SELECT path,label,width,height,bytes,created_at AS createdAt FROM cms_media ORDER BY created_at DESC,path').all().filter(row=>existsSync(resolve(root,row.path))).map(row=>({...row,uploaded:true}));
  const known=new Set(uploaded.map(row=>row.path));return [...uploaded,...builtins.filter(p=>!known.has(p)&&/^assets\/[a-zA-Z0-9/_ .-]+\.(webp|png|jpe?g)$/.test(p)&&!p.includes('..')).flatMap(path=>{try{const bytes=statSync(resolve(root,path)).size,name=path.split('/').pop();return[{path,label:titles[name]||name.replace(/[-_]/g,' ').replace(/\.[^.]+$/,''),bytes,uploaded:false}];}catch{return[];}})];}
 function upload(input,actor){
  if(typeof input.label!=='string'||!input.label.trim()||input.label.length>100||/[\x00-\x1f\x7f]/.test(input.label)||typeof input.data!=='string'||input.data.length>2800000||!/^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/.test(input.data))fail(400,'Wpisz nazwę i wybierz poprawną grafikę.');
  const bytes=Buffer.from(input.data.slice(23),'base64');if(bytes.length>2097152)fail(413,'Grafika po przygotowaniu może mieć maksymalnie 2 MB.');const size=webpSize(bytes),path='assets/ogloszenia/'+createHash('sha256').update(bytes).digest('hex')+'.webp';
  const existing=db.prepare('SELECT path FROM cms_media WHERE path=?').get(path);if(existing)return{path,duplicate:true};
  const quota=db.prepare('SELECT count(*) AS count,COALESCE(sum(bytes),0) AS bytes FROM cms_media').get();if(quota.count>=300||quota.bytes+bytes.length>209715200)fail(409,'Biblioteka osiągnęła limit miejsca. Skontaktuj się z właścicielem strony.');
  const directory=resolve(root,'assets/ogloszenia');mkdirSync(directory,{recursive:true});if(!realpathSync(directory).startsWith(realpathSync(resolve(root,'assets'))+sep))fail(400,'Niepoprawny katalog grafik.');
  let created=false;try{try{writeFileSync(resolve(root,path),bytes,{flag:'wx',mode:0o644});created=true;}catch(error){if(error.code!=='EEXIST')throw error;}
   transaction(db,()=>{db.prepare('INSERT INTO cms_media VALUES(?,?,?,?,?,?,?)').run(path,input.label.trim(),size.width,size.height,bytes.length,now(),actor.accountId);db.prepare('INSERT INTO cms_audit(action,actor,nickname,created_at,detail) VALUES(?,?,?,?,?)').run('media.uploaded',actor.accountId,actor.nickname,now(),JSON.stringify({label:input.label.trim(),path,...size,bytes:bytes.length}));});
  }catch(error){if(created)unlinkSync(resolve(root,path));throw error;}return{path,duplicate:false};
 }
 return{list,upload};
}
