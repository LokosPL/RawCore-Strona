/* Public Minecraft status via mcstatus.io v2. No credentials or server plugin. */
(() => {
  'use strict';
  const config=window.RAWCRAFT_CONFIG;
  const interval=config.status.refreshSeconds*1000;
  let state={kind:'loading',players:null,max:null,checkedAt:0};
  let timer;
  let pending=null;

  function statusUrl() {
    let address=config.serverAddress.trim();
    if(!/^(?:[a-zA-Z0-9.-]+|\[[a-fA-F0-9:]+\])(?::\d{1,5})?$/.test(address))throw new Error('Invalid Minecraft address');
    if(config.status.port)address=address.replace(/:\d+$/,'')+':'+config.status.port;
    const url=new URL('https://api.mcstatus.io/v2/status/'+config.status.edition+'/'+encodeURIComponent(address));
    if(config.status.edition==='java')url.searchParams.set('query','false');
    return url.href;
  }
  function parseStatus(data) {
    if(!data||typeof data.online!=='boolean')throw new Error('Invalid status response');
    if(!data.online)return {kind:'offline',players:0,max:null};
    if(!Number.isInteger(data.players?.online)||data.players.online<0)throw new Error('Invalid player count');
    return {kind:'online',players:data.players.online,max:Number.isInteger(data.players.max)?data.players.max:null};
  }
  function render() {
    const panel=document.querySelector('.activity-panel');
    if(!panel)return;
    const count=panel.querySelector('[data-player-count]');
    const label=panel.querySelector('[data-status-label]');
    const suffix=panel.querySelector('[data-player-suffix]');
    const heading=count?.closest('strong');
    const previousCount=count?.dataset.playerCount;
    panel.dataset.serverState=state.kind;
    const labels={loading:'Łączenie',online:'Online',offline:'Offline',unknown:'Brak danych',disabled:'Brak danych'};
    if(label)label.textContent=labels[state.kind];
    if(count){
      count.dataset.playerCount=state.players===null?'':String(state.players);
      count.textContent=state.players===null?'—':String(state.players);
    }
    if(suffix)suffix.textContent=state.players===1?' gracz':' graczy';
    if(heading)heading.setAttribute('aria-label',state.players===null?'Liczba graczy niedostępna':state.players+(state.players===1?' gracz':' graczy'));
    panel.removeAttribute('title');
    if(count&&previousCount!==count.dataset.playerCount){
      window.dispatchEvent(new CustomEvent('rawcraft:player-count',{detail:{node:count,previousCount,players:state.players}}));
    }
  }
  function schedule() {
    clearTimeout(timer);
    timer=setTimeout(()=>{
      if(document.hidden||!document.querySelector('.activity-panel'))schedule();
      else refresh();
    },interval);
  }
  async function refresh() {
    if(pending)return pending;
    if(!config.status.enabled){state={kind:'disabled',players:null,max:null,checkedAt:Date.now()};render();return;}
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),12000);
    pending=Promise.resolve().then(async()=>{
      try{
        const response=await fetch(statusUrl(),{signal:controller.signal,credentials:'omit',mode:'cors'});
        if(!response.ok)throw new Error('Status HTTP '+response.status);
        const next=parseStatus(await response.json());
        state={...next,checkedAt:Date.now()};
      }catch{
        state={kind:'unknown',players:null,max:null,checkedAt:Date.now()};
      }finally{
        clearTimeout(timeout);pending=null;render();schedule();
      }
    });
    return pending;
  }
  function resume() {
    if(document.hidden)return;
    render();
    if(Date.now()-state.checkedAt>=interval)refresh();
  }
  window.RawCraftStatus={render,refresh,parseStatus,statusUrl,get state(){return {...state};}};
  window.addEventListener('rawcraft:navigate',resume);
  document.addEventListener('visibilitychange',resume);
  render();refresh();
})();
