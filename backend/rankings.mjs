import{validateSkin}from'./core-client.mjs';
export const rankingCategories=[
 {id:'wydatki',title:'Wydatki na serwerze',unit:'walletCents',description:'Gracze, którzy wydali najwięcej środków z portfela w grze.',icon:'trophy'}
];
export function createRankingFeed({now=Date.now,maxAge=300000}={}){
 let snapshot=null,receivedAt=0;
 function accept(input){
  if(input===null){snapshot=null;receivedAt=0;return true;}
  if(!input||!Number.isSafeInteger(input.observedAt)||input.observedAt<=0||input.observedAt>now()+120000||!Array.isArray(input.categories)||input.categories.length>rankingCategories.length)return false;
  const categories=[],ids=new Set();
  for(const category of input.categories){
   if(!category||!rankingCategories.some(c=>c.id===category.id)||ids.has(category.id)||!Array.isArray(category.entries)||category.entries.length>10)return false;
   ids.add(category.id);const entries=[];let previous=Number.MAX_SAFE_INTEGER;
   for(const row of category.entries){
    if(!row||typeof row.hidden!=='boolean'||typeof row.nickname!=='string'||(!row.hidden&&!/^[A-Za-z0-9_]{3,16}$/.test(row.nickname))||!Number.isSafeInteger(row.score)||row.score<0||row.score>previous)return false;
    previous=row.score;const skin=row.hidden?null:validateSkin(row.skin);
    entries.push({nickname:row.hidden?'Ukryty gracz':row.nickname,score:row.score,hidden:row.hidden,skin});
   }
   categories.push({id:category.id,entries});
  }
  if(snapshot&&input.observedAt<snapshot.observedAt)return false;
  snapshot={observedAt:input.observedAt,categories};receivedAt=now();return true;
 }
 function read(connected){return{status:!snapshot?'unavailable':connected&&now()-receivedAt<=maxAge&&now()-snapshot.observedAt<=maxAge?'live':'stale',serverTime:now(),observedAt:snapshot?.observedAt||null,categories:rankingCategories.map(c=>({...c,entries:snapshot?.categories.find(x=>x.id===c.id)?.entries.slice(0,3)||[]}))};}
 const skinAllowed=texture=>typeof texture==='string'&&/^[a-f0-9]{32,128}$/.test(texture)&&!!snapshot?.categories.some(c=>c.entries.slice(0,3).some(e=>!e.hidden&&e.skin?.texture===texture));
 return{accept,read,skinAllowed,clear(){snapshot=null;receivedAt=0;}};
}

