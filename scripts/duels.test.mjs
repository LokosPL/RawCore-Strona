import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {existsSync} from 'node:fs';
import {Readable} from 'node:stream';
import {createDuelsPage,parseDuels} from '../backend/duels.mjs';
import {bridgeToken} from '../backend/core-bridge.mjs';
import {createSeoRenderer} from '../backend/seo.mjs';

const key='k'.repeat(40),{about,boards,tier}=globalThis.RawCraftDuels;
const card=(name,extra={})=>({name,level:7,wins:12,losses:4,kills:13,deaths:5,accuracy:61,streak:6,ratings:{sword_1v1:[1240,16]},...extra});
const feed=(change={},data={})=>({version:1,mode:'duels',label:'RawCraft Duels',state:'ALLOWED',players:14,opensAt:1767200000000,endsAt:1782800000000,...change,
  data:{version:1,edition:2,online:14,fights:5,...about,tops:{week:[['Jan_1',21,7,9],['Ola',12,4,5]],sword_1v1:[['Ola',1310,20,30],['Jan_1',1240,12,16]],obca_lista:[['X',1,1,1]]},players:[card('Jan_1',{rank:'premiumpro',title:'Gladiator'}),card('Ola',{accuracy:-1})],...data}});
async function call(page,{url,method='GET',body,auth,origin}){
  const req=Object.assign(body===undefined?Readable.from([]):Readable.from([Buffer.from(typeof body==='string'?body:JSON.stringify(body))]),{url,method,headers:{...(auth?{authorization:auth}:{}),...(origin?{origin}:{})}});
  let status=0,text='';const res={writeHead(code){status=code;return this;},end(value){text=value??'';}};const handled=await page.handle(req,res);return {handled,status,value:text?JSON.parse(text):null};
}

test('przed pierwszymi danymi strona pokazuje, co będzie w trybie',async()=>{
  const page=createDuelsPage({db:new DatabaseSync(':memory:'),key}),answer=await call(page,{url:'/api/duels'});
  assert.equal(page.open,false);assert.equal(answer.status,200);assert.equal(answer.value.status,'soon');assert.equal(answer.value.maps.length,18);assert.equal(answer.value.categories.length,16);assert.equal((await call(page,{url:'/api/duels/gracz?nick=Jan'})).status,404);assert.equal((await call(page,{url:'/inne'})).handled,false);
});
test('dane przyjmujemy tylko z kluczem mostu i zostają po restarcie',async()=>{
  const db=new DatabaseSync(':memory:');let time=1767300000000;const page=createDuelsPage({db,key,now:()=>time}),auth='Bearer '+bridgeToken(key),url='/api/core-bridge/modes',method='POST';
  assert.equal((await call(page,{url,method,body:feed()})).status,401);assert.equal((await call(page,{url,method,body:feed(),auth,origin:'https://zla.pl'})).status,401);assert.equal((await call(page,{url,auth})).status,405);assert.equal((await call(page,{url,method,auth,body:'{'})).status,400);assert.equal((await call(page,{url,method,auth,body:feed({state:'HACK'})})).status,400);assert.equal(page.open,false);
  assert.equal((await call(page,{url,method,auth,body:feed()})).status,200);assert.equal((await call(page,{url,method,auth,body:{version:1,mode:'oneblock'}})).status,200);
  const view=(await call(page,{url:'/api/duels'})).value;assert.equal(view.status,'live');assert.equal(view.online,14);assert.equal(view.edition,2);assert.deepEqual(view.tops.week[0],['Jan_1',21,7,9]);assert.equal(view.tops.obca_lista,undefined);assert.equal(view.players,undefined);
  const jan=(await call(page,{url:'/api/duels/gracz?nick=JAN_1'})).value;assert.equal(jan.name,'Jan_1');assert.deepEqual(jan.places,{week:1,sword_1v1:2});assert.equal(jan.rank,'premiumpro');assert.equal((await call(page,{url:'/api/duels/gracz?nick='+encodeURIComponent('<b>')})).status,404);
  time+=20*60000;const again=createDuelsPage({db,key,now:()=>time}),old=(await call(again,{url:'/api/duels'})).value;assert.equal(again.open,true);assert.equal(old.status,'stale');assert.equal(old.online,0);assert.equal(old.tops.week.length,2);
});
test('zła wartość odrzuca całą wiadomość',()=>{
  parseDuels(feed());
  for(const bad of [feed({version:2}),feed({players:-1}),feed({label:'<script>'}),feed({},{edition:0}),feed({},{tops:{week:[['Jan',1]]}}),feed({},{tops:null}),feed({},{players:[card('Jan',{wins:'12'})]}),feed({},{players:[card('Jan',{accuracy:140})]}),feed({},{maps:[{id:'zla mapa',title:'x',about:'y'}]}),feed({},{categories:[{id:'a1',title:'<img>',about:'y'}]}),feed({},{shop:{pass:-5,ranks:[]}})])assert.throws(()=>parseDuels(bad));
  assert.equal(parseDuels(feed({},{tops:{week:[['nick z kropką.',5,1,1],['Ola',3,1,1]]}})).tops.week.length,1);
});
test('strona ma obrazki, listy i opis dla wyszukiwarek',()=>{
  for(const one of about.categories)assert.ok(existsSync(`dist/assets/duels/kategoria-${one.id}-v1.webp`),one.id);for(const one of about.maps)assert.ok(existsSync(`dist/assets/duels/mapa-${one.id}-v1.webp`),one.id);for(const one of about.classes)assert.ok(existsSync(`dist/assets/duels/klasa-${one.id}-v1.webp`),one.id);for(const one of about.tiers)assert.ok(existsSync(`dist/assets/duels/ranga-${one.id}-v1.webp`),one.id);for(const one of about.shop.ranks)assert.ok(existsSync(`dist/assets/duels/sklep-${one.id}-v1.webp`),one.id);
  assert.equal(tier(0).id,'braz');assert.equal(tier(1310).id,'platyna');assert.equal(tier(5000).id,'legenda');assert.equal(boards.length,5);
  const seo=createSeoRenderer({html:'<!-- seo:start --><!-- seo:end --><main id="main" tabindex="-1"></main>'}),page=seo.render('/duels').html;assert.match(page,/<title>RawCraft Duels/);assert.match(page,/Pustynia Tytanów/);assert.match(seo.sitemap(),/rawcraft\.pl\/duels</);
});
