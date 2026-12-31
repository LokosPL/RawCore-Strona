import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Readable} from 'node:stream';
import {openStore} from '../backend/store.mjs';
import {createDiscordInvite,validInvite} from '../backend/discord-invite.mjs';
import {createCoreBridge,bridgeToken} from '../backend/core-bridge.mjs';

const ask=(invite,url,method='GET')=>{const out={};const used=invite.handle({url,method},{writeHead(status,headers){out.status=status;out.headers=headers;return this;},end(){}});return {used,...out};};
const BOT='https://discord.gg/abcDEF123',SPARE='https://discord.gg/zapasowy';

test('przyjmowane są tylko prawdziwe zaproszenia',()=>{
  for(const good of [BOT,'https://discord.com/invite/abc_-9'])assert.equal(validInvite(good),true,good);
  for(const bad of ['http://discord.gg/abc','https://discord.gg/','https://discord.gg/abc?x=1','https://discord.gg.zly.pl/abc','https://zly.pl/discord.gg/abc','javascript:alert(1)','https://discord.gg/abc\r\nX: y',null,7,{}])assert.equal(validInvite(bad),false,String(bad));
});
test('adres /discord prowadzi do linku z bota i pamięta go po restarcie',()=>{
  const db=openStore(':memory:');let time=1000;const invite=createDiscordInvite({db,fallback:SPARE,now:()=>time});
  assert.equal(ask(invite,'/discord').headers.Location,SPARE);
  assert.equal(invite.accept(BOT),true);
  const answer=ask(invite,'/discord?z=gry');assert.equal(answer.status,302);assert.equal(answer.headers.Location,BOT);assert.equal(answer.headers['Cache-Control'],'no-store');
  assert.equal(invite.accept(''),false);assert.equal(invite.accept('https://zly.pl/'),false);assert.equal(invite.current(),BOT);
  // Nowy link zastępuje stary od razu, a po restarcie strony i bez Lobby nadal działa.
  time+=5000;assert.equal(invite.accept('https://discord.gg/nowyLink'),true);
  assert.equal(createDiscordInvite({db,fallback:SPARE}).current(),'https://discord.gg/nowyLink');
  assert.equal(ask(invite,'/discordy').used,false);assert.equal(ask(invite,'/discord','POST').status,405);
  assert.equal(ask(createDiscordInvite({db:openStore(':memory:'),fallback:'zły'}),'/discord').headers.Location,'/kontakt');
});
test('most przekazuje link z Lobby',async()=>{
  const key='x'.repeat(40),seen=[];const bridge=createCoreBridge({key,waitMs:5,onDiscord:url=>seen.push(url)});
  const poll=async data=>{const req=Readable.from([Buffer.from(JSON.stringify({version:1,instance:'lobby-instance-0001',ready:true,...data}))]);Object.assign(req,{url:'/api/core-bridge/poll',method:'POST',headers:{authorization:'Bearer '+bridgeToken(key),'content-type':'application/json'}});let status;await new Promise(done=>{bridge.handle(req,{destroyed:false,writableEnded:false,writeHead(code){status=code;},end(){this.writableEnded=true;done();},once(){}});});return status;};
  assert.equal(await poll({discord:BOT}),200);assert.equal(await poll({}),200);assert.equal(await poll({discord:null}),200);
  assert.deepEqual(seen,[BOT,null]);bridge.close();
});
test('przyciski i podstrona kontaktu nie mają linku wpisanego na stałe',()=>{
  const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
  for(const file of ['dist/app.js','dist/index.html','dist/config-adapter.js','dist/konto.js','backend/seo.mjs'])assert.equal(/discord\.gg\/[A-Za-z0-9]/.test(read(file)),false,file);
  assert.ok(read('dist/app.js').includes("window.open('/discord'"));assert.ok(read('backend/seo.mjs').includes('href="/discord"'));
});
