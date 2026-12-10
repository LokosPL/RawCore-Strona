const profileError=()=>Object.assign(new Error('Core zwrócił niepoprawny profil. Spróbuj później.'),{status:502});
export function validateCoreIdentity(value){
  if(!value||typeof value.uuid!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.uuid))throw profileError();
  return {uuid:value.uuid.toLowerCase()};
}
export const validateSkin=value=>value&&typeof value.texture==='string'&&/^[a-f0-9]{32,128}$/.test(value.texture)&&['classic','slim'].includes(value.model)?{texture:value.texture,model:value.model}:null;
export const validateSpendingPosition=value=>value&&Number.isSafeInteger(value.observedAt)&&value.observedAt>0&&(value.place===null||Number.isSafeInteger(value.place)&&value.place>0)?{place:value.place,observedAt:value.observedAt}:null;
/** RawCoins of a player (grosze): balance, 7 daily earnings (oldest first) and the newest ledger lines. Anything off → null, the tile then shows a dash. */
export function validateRawcoins(value){
  if(!value||typeof value!=='object'||Array.isArray(value))return null;
  const {balance,earnedDays,history}=value;
  if(!Number.isSafeInteger(balance)||balance<0||!Array.isArray(earnedDays)||earnedDays.length!==7||!earnedDays.every(n=>Number.isSafeInteger(n)&&n>=0)||!Array.isArray(history)||history.length>60)return null;
  const lines=[];
  for(const row of history){
    if(!row||!Number.isSafeInteger(row.amount)||row.amount===0||!Number.isSafeInteger(row.at)||row.at<=0||typeof row.reason!=='string')return null;
    lines.push({amount:row.amount,reason:row.reason.slice(0,40).replace(/[^a-z0-9_:-]/gi,''),at:row.at});
  }
  return {balance,earnedDays:[...earnedDays],history:lines};
}
export function validateCheckoutRecipient(value,nickname){
  if(!value||typeof value.accountId!=='string'||!value.accountId.length||value.accountId.length>128||/[\s\x00-\x1f\x7f]/.test(value.accountId)||typeof value.uuid!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.uuid)||typeof value.nickname!=='string'||!/^[A-Za-z0-9_]{3,16}$/.test(value.nickname)||value.nickname.toLowerCase()!==nickname.toLowerCase())throw profileError();
  return{accountId:value.accountId,uuid:value.uuid.toLowerCase(),nickname:value.nickname};
}
export function validateCoreProfile(value,expectedAccountId){
  if(!value || typeof value!=='object' || Array.isArray(value))throw profileError();
  const {accountId,uuid,name,rank,playTimeMillis,walletCents,moneyCents}=value;
  const cents=n=>Number.isSafeInteger(n)&&n>=0;
  if(typeof accountId!=='string'||!accountId.length||accountId.length>128||/[\s\x00-\x1f\x7f]/.test(accountId)||
     expectedAccountId!==undefined&&accountId!==expectedAccountId||
     typeof uuid!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(uuid)||
     typeof name!=='string'||!/^[A-Za-z0-9_]{3,16}$/.test(name)||typeof rank!=='string'||!rank.trim()||rank.length>64||
     !cents(playTimeMillis)||!cents(walletCents)||!cents(moneyCents))throw profileError();
  const skin=validateSkin(value.skin);
  const spendingPosition=validateSpendingPosition(value.spendingPosition);
  const rawcoins=validateRawcoins(value.rawcoins);
  return {accountId,uuid:uuid.toLowerCase(),nickname:name,rank:rank.trim(),balanceGrosze:walletCents,moneyGrosze:moneyCents,playSeconds:Math.floor(playTimeMillis/1000),...(skin?{skin}:{}),...(spendingPosition?{spendingPosition}:{}),...(rawcoins?{rawcoins}:{})};
}

export function createCoreClient({url,key,fetcher=fetch}){
  let base;
  try{base=new URL(url);}catch{throw Error('CORE_API_URL: podaj adres HTTPS API core’a.');}
  if(base.username||base.password||base.search||base.hash||base.pathname!=='/'||
     !(base.protocol==='https:'||base.protocol==='http:'&&base.hostname==='127.0.0.1'))throw Error('CORE_API_URL wymaga HTTPS albo lokalnego http://127.0.0.1:PORT, bez ścieżki i danych logowania.');
  if(typeof key!=='string'||!key.trim()||/[\r\n]/.test(key))throw Error('Uzupełnij CORE_API_KEY w środowisku serwera.');
  async function request(path,payload,expectedAccountId,validate=value=>validateCoreProfile(value,expectedAccountId)){
    let response;
    try{
      response=await fetcher(base.origin+path,{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json',Accept:'application/json'},
        body:JSON.stringify(payload),redirect:'error',signal:AbortSignal.timeout(12000)});
    }catch{throw Object.assign(new Error(path.endsWith('/exchange')?'Nie potwierdzono wyniku logowania. Wygeneruj nowy kod w grze i spróbuj ponownie.':'Nie udało się odświeżyć profilu. Wyświetlamy ostatnie dane.'),{status:502});}
    if(response.status===401)throw Object.assign(new Error(path.endsWith('/exchange')?'Kod jest niepoprawny, wykorzystany lub wygasł. Wpisz /strona w grze i pobierz nowy.':'Sesja wymaga ponownego połączenia z kontem Minecraft.'),{status:401});
    if(response.status!==200)throw Object.assign(new Error('Serwer Minecraft jest chwilowo niedostępny. Spróbuj później.'),{status:503});
    let text='';
    try{
      const reader=response.body.getReader();let size=0;const chunks=[];
      while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>16384){await reader.cancel();throw Error();}chunks.push(value);}
      text=Buffer.concat(chunks).toString('utf8');
      return validate(JSON.parse(text));
    }catch(error){if(error.status)throw error;throw profileError();}
  }
  return Object.freeze({exchange:(code,owner)=>request('/v1/login/exchange',{code,...owner}),profile:(accountId,discordId)=>request('/v1/profile',{accountId,...(discordId?{discordId}:{})},accountId),identity:discordId=>request('/v1/identity',{discordId},undefined,validateCoreIdentity)});
}
