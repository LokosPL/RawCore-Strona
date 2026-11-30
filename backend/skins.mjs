const cache=new Map(),pending=new Map();
export function validateSkinPng(bytes){
  if(bytes.length<33||bytes.length>131072||!bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))||bytes.toString('ascii',12,16)!=='IHDR'||bytes.readUInt32BE(16)!==64||![32,64].includes(bytes.readUInt32BE(20)))throw Error('Niepoprawna tekstura skina.');
  return bytes;
}
export async function skinPng(texture,fetcher=fetch){
  if(!/^[a-f0-9]{32,128}$/.test(texture))throw Error('Niepoprawna tekstura skina.');
  if(cache.has(texture))return cache.get(texture);
  if(pending.has(texture))return pending.get(texture);
  if(pending.size>=16)throw Error('Spróbuj ponownie.');
  const task=(async()=>{
    const response=await fetcher('https://textures.minecraft.net/texture/'+texture,{redirect:'error',signal:AbortSignal.timeout(5000),headers:{Accept:'image/png'}});
    if(!response.ok)throw Error('Tekstura jest chwilowo niedostępna.');
    const chunks=[];let size=0;
    for await(const chunk of response.body){size+=chunk.length;if(size>131072)throw Error('Niepoprawna tekstura.');chunks.push(chunk);}
    const bytes=validateSkinPng(Buffer.concat(chunks));
    if(cache.size>=64)cache.delete(cache.keys().next().value);cache.set(texture,bytes);return bytes;
  })().finally(()=>pending.delete(texture));pending.set(texture,task);return task;
}
