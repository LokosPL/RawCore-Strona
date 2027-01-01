import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {existsSync,readFileSync} from 'node:fs';
import {Readable} from 'node:stream';
import {createModesPage,parseMode} from '../backend/modes.mjs';
import {createDuelsPage} from '../backend/duels.mjs';
import {bridgeToken} from '../backend/core-bridge.mjs';
import {createSeoRenderer} from '../backend/seo.mjs';

const key='k'.repeat(40),T=1798800000000;
const mode=(id,change={})=>({version:1,mode:id,label:id==='survival'?'Survival':'Tryb '+id,description:'Opis',state:'ALLOWED',access:'PUBLICZNY',players:7,edition:2,startedAt:T-1000,opensAt:0,endsAt:0,breakUntil:0,...change});
const list=(...modes)=>({version:1,mode:'*',modes});
const lists={version:1,edition:2,lists:[{id:'punkty',title:'Punkty walki',about:'Za walki.',rows:[['Jan_1','120 pkt'],['Ukryty gracz','90 pkt']]}]};
function ask(page,url,{method='GET',body,auth}={}){const req=Object.assign(Readable.from(body===undefined?[]:[Buffer.from(JSON.stringify(body))]),{url,method,headers:auth?{authorization:auth}:{}});let status=0,text='';const res={writeHead(code){status=code;return this;},end(value){text=value??'';}};return Promise.resolve(page.handle(req,res)).then(handled=>({handled,status,value:text?JSON.parse(text):null}));}

test('nowy tryb pojawia się sam, a ukryty znika razem z rankingami',async()=>{
  const db=new DatabaseSync(':memory:');let time=T;const page=createModesPage({db,now:()=>time});
  assert.deepEqual(page.view(),{version:1,known:false,fresh:false,updatedAt:null,modes:[]});assert.equal(page.hidden('duels'),false,'bez danych niczego nie ukrywamy');
  page.accept(mode('duels',{access:'PRZYGOTOWANIA',opensAt:T+86400000}));page.accept(mode('survival',{data:lists}));page.accept(mode('skyblock'));page.accept(list('survival','duels','skyblock'));
  const view=page.view();assert.deepEqual(view.modes.map(m=>m.id),['survival','duels','skyblock']);assert.equal(view.fresh,true);assert.equal(view.modes[1].access,'PRZYGOTOWANIA');assert.equal(view.modes[0].lists,true);assert.equal(view.modes[2].lists,false);
  assert.deepEqual((await ask(page,'/api/modes/rankingi?tryb=survival')).value.lists[0].rows[0],['Jan_1','120 pkt']);
  page.accept(list('survival','skyblock'));assert.equal(page.hidden('duels'),true);assert.deepEqual(page.view().modes.map(m=>m.id),['survival','skyblock']);assert.equal((await ask(page,'/api/modes/rankingi?tryb=duels')).status,404);
  // stan bez nowych list nie kasuje rankingów, a po restarcie strony wszystko zostaje
  page.accept(mode('survival',{access:'PRZERWA',breakUntil:T+600000}));const again=createModesPage({db,now:()=>time});assert.equal(again.view().modes[0].access,'PRZERWA');assert.equal(again.view().modes[0].lists,true);assert.equal(again.hidden('duels'),true);
  // gdy Lobby milczy, nie udajemy, że tryb jest otwarty
  time+=13*60000;const old=again.view();assert.equal(old.fresh,false);assert.equal(old.modes[0].access,null);assert.equal(old.modes[0].players,null);assert.equal(old.modes[0].label,'Survival');
});
test('most przekazuje każdy tryb, a złe dane odrzuca w całości',async()=>{
  const db=new DatabaseSync(':memory:'),modes=createModesPage({db}),duels=createDuelsPage({db,key,onMode:modes.accept,hidden:modes.hidden}),auth='Bearer '+bridgeToken(key),post=body=>ask(duels,'/api/core-bridge/modes',{method:'POST',body,auth});
  assert.equal((await post(mode('survival'))).status,200);assert.equal((await post(mode('duels',{access:'ZAMKNIETY'}))).status,200,'tryb bez danych swojej podstrony też ma stan');assert.equal((await post(list('survival'))).status,200);assert.equal((await ask(duels,'/api/duels')).status,404,'ukryty tryb nie zdradza danych');
  assert.equal((await ask(duels,'/api/core-bridge/modes',{method:'POST',body:mode('survival')})).status,401);
  for(const bad of [mode('survival',{access:'HACK'}),mode('survival',{access:'UKRYTY'}),mode('Zly Tryb'),mode('survival',{label:'<b>x</b>'}),mode('survival',{players:-1}),mode('survival',{opensAt:'jutro'}),{version:1,mode:'*',modes:['<x>']},{version:1,mode:'*'},mode('survival',{data:{version:1,lists:[{id:'a',title:'A',rows:[['<i>',1]]}]}})])assert.equal((await post(bad)).status,400,JSON.stringify(bad));
  assert.equal(modes.view().modes[0].access,'PUBLICZNY');
  assert.equal(parseMode({...mode('survival'),access:undefined,state:'MAINTENANCE'}).access,'PRZERWA','starsze Lobby');
});
test('podstrony mają grafiki, treść dla wyszukiwarek i nowe menu',()=>{
  const {modes,survival}=globalThis.RawCraftModes,page=readFileSync('dist/index.html','utf8');
  for(const name of [...Object.values(modes).map(m=>m.art),'nowy',...survival.sections.map(s=>s.image).filter(Boolean),...survival.gallery.map(([n])=>n)])assert.ok(existsSync(`dist/assets/tryby/${name}-v1.webp`),name);
  const menu=page.match(/<nav class="desktop-nav"[\s\S]*?<\/nav>/)[0];assert.deepEqual([...menu.matchAll(/<\/svg>([^<]+)<\/a>/g)].map(m=>m[1]),['Strona główna','Tryby','Aktualności','Sklep','Rankingi','Discord']);
  const foot=page.match(/<footer[\s\S]*?<\/footer>/)[0];for(const link of ['/faq','/kontakt','/voicechat','/regulamin','/polityka-prywatnosci','/pomoc'])assert.ok(foot.includes(`href="${link}"`),link);assert.ok(foot.includes('data-network-status'));
  const seo=createSeoRenderer({html:'<!-- seo:start --><!-- seo:end --><main id="main" tabindex="-1"></main>'});for(const [path,text] of [['/tryby','Tryby gry'],['/survival','Otchłań i End'],['/rankingi','Rankingi'],['/pomoc','Nie mogę wejść']])assert.match(seo.render(path).html,new RegExp(text),path);assert.match(seo.sitemap(),/rawcraft\.pl\/survival</);
});
