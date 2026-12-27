import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createEventFeed} from '../backend/server-events.mjs';

globalThis.window=globalThis;
await import('../dist/wydarzenia-opisy.js');
const guides=globalThis.RawCraftEventGuides,hour=3600000;
const event=(id,type,now)=>({id,type,title:'Test',description:'Opis',startsAt:now+hour,endsAt:now+2*hour,active:false,paused:false,seasonal:false,source:'calendar'});

test('cały tydzień mieści się w planie',()=>{
  const now=Date.now(),feed=createEventFeed({now:()=>now});
  const send=count=>feed.accept({observedAt:now,timeZone:'Europe/Warsaw',automaticEnabled:true,items:Array.from({length:count},(_,i)=>event('c:'+i,'noc',now))});
  assert.equal(send(100),true);
  assert.equal(feed.read(true).items.length,100);
  assert.equal(send(121),false);
});
test('każde wydarzenie z serwera ma opis',()=>{
  for(const type of ['zima','halloween','wielkanoc','lato','zabojstwa','meteory','zniwa','wedkowanie','lowy','otchlan','noc','rotacja','boost','skup','strefa','podsumowanie','deszcz-kluczy'])
    assert.equal(guides.all.filter(g=>g.types.includes(type)).length,1,type);
  for(const g of guides.all){
    assert.ok(guides.groups.some(group=>group.id===g.group),g.id);
    assert.ok(g.steps.length>=1&&g.rewards.length>=1&&g.about&&g.when&&g.command,g.id);
  }
  assert.equal(new Set(guides.all.map(g=>g.id)).size,guides.all.length);
});
test('strona wczytuje opisy przed planem',()=>{
  const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
  assert.ok(html.indexOf('wydarzenia-opisy.js')<html.indexOf('wydarzenia.js?'));
  assert.ok(html.includes('data-account-guest><strong>Odblokuj więcej korzyści'));
});
