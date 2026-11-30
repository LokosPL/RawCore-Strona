/* Normalize public configuration once; render all client-authored text safely. */
(() => {
  'use strict';
  const base=window.RAWCRAFT_USTAWIENIA?window.RawCraftSettings.convert(window.RAWCRAFT_USTAWIENIA):window.RAWCRAFT_CONFIG||{};
  const raw={...base,...(window.RAWCRAFT_PUBLIC_CONTENT||{})};
  const text=(value,fallback='')=>typeof value==='string'?value:fallback;
  const lines=(value,fallback=[])=>Array.isArray(value)?value.filter(v=>typeof v==='string'):fallback;
  function rulesDocument(paragraphs) {
    const source=paragraphs.join('\n\n');
    const headings=[...source.matchAll(/^§\s*(\d+)\.\s*([^\r\n]+)|^ZAŁĄCZNIK NR (\d+)\r?\n([^\r\n]+)/gm)];
    if(!headings.length)return {intro:paragraphs,sections:[]};
    return {
      intro:source.slice(0,headings[0].index).trim().split(/\n\s*\n/).filter(Boolean),
      sections:headings.map((heading,index)=>({
        id:heading[1]?'paragraf-'+heading[1]:'zalacznik-'+heading[3],
        label:heading[1]?'§ '+heading[1]:'Załącznik '+heading[3],
        title:heading[2]||heading[4],attachment:!heading[1],
        paragraphs:source.slice(heading.index+heading[0].length,headings[index+1]?.index??source.length).trim().split(/\n\s*\n/).filter(Boolean)
      }))
    };
  }
  const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function privacyDocument(paragraphs){
    const source=paragraphs.join('\n\n'),headings=[...source.matchAll(/^(\d{1,2})\.\s+([^\r\n]+)$/gm)];
    if(!headings.length)return {intro:paragraphs,sections:[]};
    return {intro:source.slice(0,headings[0].index).trim().split(/\n\s*\n/).filter(Boolean),sections:headings.map((heading,index)=>({id:'prywatnosc-'+heading[1],label:heading[1]+'.',title:heading[2],paragraphs:source.slice(heading.index+heading[0].length,headings[index+1]?.index??source.length).trim().split(/\n\s*\n/).filter(Boolean)}))};
  }
  function imageUrl(value) {
    if(typeof value!=='string')return 'assets/hero-minecraft-v2.webp';
    if(/^assets\/[a-zA-Z0-9/_ .-]+$/.test(value)&&!value.includes('..'))return value;
    try { const url=new URL(value); if(url.protocol==='https:')return url.href; } catch {}
    return 'assets/hero-minecraft-v2.webp';
  }
  const colors=new Set(['gold','purple','orange']);
  const categories=new Set(['rangi','klucze','portfel']);
  const news=(Array.isArray(raw.news)?raw.news:[]).filter(item=>item&&item.published!==false&&typeof item.title==='string').map((item,index)=>({
    id:text(item.id,'wpis-'+(index+1)),title:item.title,category:text(item.category,'OGŁOSZENIE'),
    date:/^\d{4}-\d{2}-\d{2}$/.test(item.date)?item.date:'',excerpt:text(item.excerpt),
    paragraphs:lines(item.paragraphs),image:imageUrl(item.image),imageAlt:text(item.imageAlt,item.title),appearance:item.appearance,engagement:item.engagement
  }));
  const products=(Array.isArray(raw.products)?raw.products:[]).filter(p=>p&&typeof p.id==='string'&&typeof p.name==='string'&&typeof p.price==='number'&&Number.isFinite(p.price)&&p.price>=0).map(p=>({
    id:p.id,name:p.name,price:p.price,description:text(p.description),features:lines(p.features),
    category:categories.has(p.category)?p.category:'rangi',color:colors.has(p.color)?p.color:'gold',icon:text(p.icon,'star')
  }));
  let topup = {...window.RawCraftTopups.defaults,...raw.topup};
  try { window.RawCraftTopups.validate(topup); window.RawCraftTopups.quote(topup.defaultGrosze,topup); if(!Array.isArray(topup.presets))throw Error();topup.presets.forEach(amount=>window.RawCraftTopups.quote(amount,topup)); }
  catch { topup={...window.RawCraftTopups.defaults,enabled:false}; }
  const config={...raw,topup,serverName:text(raw.serverName,'RawCraft'),serverAddress:text(raw.serverAddress,'rawcraft.tasrv.com'),
    addressConfirmed:raw.addressConfirmed===true,home:raw.home||{},pages:raw.pages||{},
    appearance:{discordNeonSeconds:Math.max(2,Math.min(30,Number(raw.appearance?.discordNeonSeconds)||6.5))},
    status:{enabled:raw.status?.enabled!==false,edition:raw.status?.edition==='bedrock'?'bedrock':'java',
      port:Number.isInteger(raw.status?.port)&&raw.status.port>0&&raw.status.port<=65535?raw.status.port:null,
      refreshSeconds:Math.max(60,Math.min(3600,Number(raw.status?.refreshSeconds)||60))},
    news,products,privacy:lines(raw.privacy),rules:lines(raw.rules),faq:(Array.isArray(raw.faq)?raw.faq:[]).filter(item=>item&&typeof item.question==='string').map(item=>({group:text(item.group,'Pytania'),question:item.question,answer:text(item.answer)}))
  };
  function dateLabel(value) {
    if(!value)return '';
    const date=new Date(value+'T12:00:00');
    return Number.isNaN(date.getTime())?'':new Intl.DateTimeFormat('pl-PL',{day:'2-digit',month:'2-digit',year:'numeric'}).format(date);
  }
  config.connectionAddress=config.status.port?config.serverAddress.replace(/:\d+$/,'')+':'+config.status.port:config.serverAddress;
  config.rulesDocument=rulesDocument(config.rules);
  config.privacyDocument=privacyDocument(config.privacy);
  window.RAWCRAFT_CONFIG=config;
  window.RawCraftContent={esc,lines,imageUrl,dateLabel};
  document.documentElement.style.setProperty('--discord-neon-duration',config.appearance.discordNeonSeconds+'s');
})();
