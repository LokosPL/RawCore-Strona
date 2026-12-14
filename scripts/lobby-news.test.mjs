import test from 'node:test';
import assert from 'node:assert/strict';
import {lobbyPost} from '../backend/lobby-news.mjs';

test('Lobby posts only with a lobby- id and a title', ()=>{
  const post=lobbyPost({version:1,id:'lobby-sezon-2026-zima',title:'❄ Zima na Lobby',excerpt:'x',paragraphs:['a','']},Date.UTC(2026,11,14));
  assert.equal(post.id,'lobby-sezon-2026-zima');
  assert.deepEqual(post.paragraphs,['a']);
  assert.equal(post.date,'2026-12-14');
  assert.throws(()=>lobbyPost({version:1,id:'aktualizacja-1',title:'x'},0));
  assert.throws(()=>lobbyPost({version:1,id:'lobby-ok-id',title:'  '},0));
});
