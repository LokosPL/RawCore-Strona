const clean=(value,max)=>typeof value==='string'&&value.trim().length>0&&value.length<=max&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(value);
const integer=value=>Number.isSafeInteger(value)&&value>0;
export const emptyEventFeed=now=>({status:'unavailable',serverTime:now,observedAt:null,timeZone:'Europe/Warsaw',automaticEnabled:null,items:[]});
export function createEventFeed({now=Date.now,maxAge=60000}={}){
  let snapshot=null,receivedAt=0;
  function accept(input){
    if(input===null){snapshot=null;receivedAt=0;return true;}
    if(!input||!integer(input.observedAt)||Math.abs(now()-input.observedAt)>120000||typeof input.automaticEnabled!=='boolean'||!clean(input.timeZone,64)||!Array.isArray(input.items)||input.items.length>120)return false;
    try{new Intl.DateTimeFormat('pl-PL',{timeZone:input.timeZone}).format(0);}catch{return false;}
    const items=[],ids=new Set();
    for(const item of input.items){
      if(!item||!clean(item.id,100)||ids.has(item.id)||!clean(item.type,32)||!/^[a-z0-9_-]+$/.test(item.type)||!clean(item.title,64)||typeof item.description!=='string'||item.description.length>180||/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(item.description)||!integer(item.startsAt)||!integer(item.endsAt)||item.endsAt<=item.startsAt||item.startsAt<now()-366*86400000||item.startsAt>now()+8*86400000||item.endsAt>now()+366*86400000||typeof item.active!=='boolean'||typeof item.paused!=='boolean'||typeof item.seasonal!=='boolean'||!['active','calendar','manual'].includes(item.source)||item.active&&item.paused)return false;
      const detail={};
      for(const name of ['rewards','requirements'])if(item[name]!==undefined){
        if(!Array.isArray(item[name])||item[name].length>6||item[name].some(value=>!clean(value,160)))return false;
        detail[name]=item[name].map(value=>value.trim());
      }
      ids.add(item.id);items.push({id:item.id,type:item.type,title:item.title,description:item.description,startsAt:item.startsAt,endsAt:item.endsAt,active:item.active,paused:item.paused,seasonal:item.seasonal,source:item.source,...detail});
    }
    if(snapshot&&input.observedAt<snapshot.observedAt)return false;
    snapshot={observedAt:input.observedAt,timeZone:input.timeZone,automaticEnabled:input.automaticEnabled,items};receivedAt=now();return true;
  }
  function read(connected){
    const time=now();if(!snapshot)return emptyEventFeed(time);
    const status=connected&&time-receivedAt<=maxAge&&time-snapshot.observedAt<=maxAge&&snapshot.observedAt-time<=120000?'live':'stale';
    const items=snapshot.items.filter(i=>i.endsAt>time).map(i=>({id:i.id,type:i.type,title:i.title,description:i.description,startsAt:i.startsAt,endsAt:i.endsAt,status:i.active?'active':i.paused?'paused':'upcoming',seasonal:i.seasonal,source:i.source,...(i.rewards?{rewards:i.rewards}:{}),...(i.requirements?{requirements:i.requirements}:{})}));
    return {status,serverTime:time,observedAt:snapshot.observedAt,timeZone:snapshot.timeZone,automaticEnabled:snapshot.automaticEnabled,items};
  }
  return {accept,read,clear(){snapshot=null;receivedAt=0;}};
}
