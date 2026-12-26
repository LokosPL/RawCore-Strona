import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseMods,createVoiceDownloads,mergeMods} from '../backend/voicechat.mjs';
import {createSeoRenderer} from '../backend/seo.mjs';

const mod=globalThis.RawCraftVoiceMod;
const entry=(number,games,extra={})=>({version_number:number,version_type:'beta',status:'listed',loaders:[number.split('-')[0]],game_versions:games,date_published:'2026-12-12T17:00:00Z',
  files:[{primary:true,size:5000000,url:'https://cdn.modrinth.com/data/9eGKb6K1/versions/AAAAAAAA/voicechat-'+number.replace('+','%2B')+'.jar'}],...extra});
const answer=value=>({ok:true,text:async()=>JSON.stringify(value)});

test('the stored list has a file or a page for every game and loader',()=>{
  assert.equal(mod.games[0],'26.4.1');assert.equal(mod.games.at(-1),'1.21.6');
  for(const game of mod.games)for(const loader of mod.loaders){
    const item=mod.find(mod.files,game,loader.id);
    if(game!=='26.4'||loader.id!=='neoforge')assert.ok(item,game+' '+loader.id);
    if(item){assert.match(mod.name(item),new RegExp('^voicechat-'+loader.id+'-.*\\.jar$'));assert.match(mod.megabytes(item.size),/^\d,\d MB$/);}
  }
  assert.deepEqual([...mod.games].sort(mod.newestFirst),mod.games);
});
test('a game version typed the old way is understood',()=>{
  assert.equal(mod.game('1.26.3'),'26.3');assert.equal(mod.game('26.4.1'),'26.4.1');assert.equal(mod.game('1.21.6'),'1.21.6');
  for(const wrong of ['1.21.5','1.20.1','26.3-rc-1','',null,'<b>'])assert.equal(mod.game(wrong),null);
});
test('the newest finished file wins and test builds never do',()=>{
  const chosen=chooseMods([entry('fabric-1.21.10-2.6.9',['1.21.10']),entry('fabric-1.21.10-2.6.28',['1.21.10']),entry('fabric-2.7.0-pre3+26.4.1',['26.4.1']),
    entry('fabric-2.6.28+26.4.1',['26.4.1','26.4']),entry('neoforge-2.9.0+26.4.1',['26.4.1'],{version_type:'alpha'}),entry('forge-2.6.28+26.4',['26.4','26.5-snapshot-1','1.21.1']),
    entry('fabric-2.8.0+26.3',['26.3'],{files:[{primary:true,size:5,url:'https://cdn.modrinth.com.evil.pl/data/9eGKb6K1/versions/AAAAAAAA/x.jar'}]})]);
  assert.deepEqual(chosen.games,['26.4.1','26.4','1.21.10']);
  assert.equal(mod.find(chosen.files,'1.21.10','fabric').version,'2.6.28');
  assert.equal(mod.find(chosen.files,'26.4','fabric').url,mod.find(chosen.files,'26.4.1','fabric').url);
  assert.equal(mod.find(chosen.files,'26.4.1','neoforge'),null);assert.equal(mod.find(chosen.files,'26.3','fabric'),null);
});
test('a new game appears by itself and missing files come from the stored list',()=>{
  const all=mergeMods(chooseMods([entry('fabric-2.8.1+26.5',['26.5'])]));
  assert.equal(all.games[0],'26.5');assert.equal(mod.find(all.files,'26.5','fabric').version,'2.8.1');
  assert.equal(mod.find(all.files,'26.3','forge').url,mod.find(mod.files,'26.3','forge').url);
});
test('the page works without Modrinth and asks it rarely',async()=>{
  let time=1e12,calls=0,broken=true;
  const downloads=createVoiceDownloads({now:()=>time,wait:50,fetch:async url=>{calls++;if(broken)throw Error('offline');return url.includes('/version?')?answer([entry('fabric-2.8.1+26.5',['26.5'])]):answer({game_versions:['1.21.6','26.5','26.5-pre-1']});}});
  assert.deepEqual((await downloads.read()).games,mod.games);assert.equal(calls,1);
  await downloads.read();assert.equal(calls,1,'after a mistake it waits');
  broken=false;time+=11*60000;const fresh=await downloads.read();assert.equal(fresh.games[0],'26.5');assert.equal(calls,3);
  time+=3600000;await downloads.read();assert.equal(calls,3,'an hour later the list is still fresh');
});
test('a slow Modrinth does not hold the visitor',async()=>{
  const downloads=createVoiceDownloads({wait:20,fetch:()=>new Promise(()=>{})}),start=Date.now();
  assert.deepEqual((await downloads.read()).games,mod.games);assert.ok(Date.now()-start<1000);
});
test('the page is readable without scripts and is in the sitemap',()=>{
  const seo=createSeoRenderer({html:'<!-- seo:start --><!-- seo:end --><main id="main" tabindex="-1"></main>'}),page=seo.render('/voicechat').html;
  assert.match(page,/<title>Voicechat/);assert.match(page,/voicechat-fabric-2\.6\.28%2B26\.3\.jar/);assert.match(seo.sitemap(),/rawcraft\.pl\/voicechat</);
});
