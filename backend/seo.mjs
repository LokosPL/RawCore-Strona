import '../dist/seo-data.js';
import '../dist/news-view.js';
import '../dist/voicechat-data.js';
import '../dist/duels-data.js';
import '../dist/tryby-data.js';
import {activeRecoveryBanner} from './recovery-banner.mjs';
const seo=globalThis.RawCraftSeoData;
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const text=items=>(Array.isArray(items)?items:[]).filter(x=>typeof x==='string').map(p=>'<p>'+esc(p).replace(/\n/g,'<br>')+'</p>').join('');
export function metaHead(value){
 const meta=(attr,key,content)=>`<meta ${attr}="${key}" content="${esc(content)}">`;
 return ['<title>'+esc(value.title)+'</title>',meta('name','description',value.description),meta('name','robots',value.robots),'<link rel="canonical" href="'+esc(value.canonical)+'">',
 ...Object.entries({'og:type':'website','og:site_name':value.siteName,'og:locale':'pl_PL','og:title':value.title,'og:description':value.description,'og:url':value.canonical,'og:image':value.image,'og:image:secure_url':value.image,'og:image:type':'image/png','og:image:width':'1200','og:image:height':'630','og:image:alt':value.imageAlt}).map(([k,v])=>meta('property',k,v)),
 ...Object.entries({'twitter:card':'summary_large_image','twitter:title':value.title,'twitter:description':value.description,'twitter:image':value.image,'twitter:image:alt':value.imageAlt}).map(([k,v])=>meta('name',k,v)),
 '<script type="application/ld+json" id="seo-jsonld">'+JSON.stringify(value.structured).replace(/</g,'\\u003c')+'</script>'].join('\n');
}
export function createSeoRenderer({html,configuration={}}){
 const news=seo.published(configuration),home=html.match(/<template id="home-template">([\s\S]*?)<\/template>/)?.[1]||'';
 function body(url,meta){
  if(url.pathname==='/'){
    const latest=news[0],preview=latest?`<a class="news-preview" href="/aktualnosci?post=${encodeURIComponent(latest.id)}"><div class="news-thumbnail"></div><div><h3>${esc(latest.title)}</h3><p>${esc(latest.excerpt)}</p><span class="tag">${esc(latest.category)}</span></div></a>`:'<div class="news-preview"><p>Brak aktualności. Zajrzyj tu wkrótce.</p></div>';
    return home.replace(/<a class="news-preview"[\s\S]*?<\/a>/,preview);
  }
  const heading=configuration.pages?.[meta.key]?.title||meta.label,description=configuration.pages?.[meta.key]?.description||meta.description;
  const hero=`<section class="page-hero"><div class="container"><div class="breadcrumbs"><a href="/">Strona główna</a><span>/</span>${esc(meta.label)}</div><h1>${esc(heading)}</h1><p>${esc(description)}</p></div></section>`;
  let content='';
  if(meta.key==='rules'||meta.key==='privacy')content='<article class="prose panel">'+text(configuration[meta.key==='rules'?'rules':'privacy'])+'</article>';
  else if(meta.key==='faq')content=(configuration.faq||[]).map(item=>`<details class="faq-item"><summary>${esc(item.question)}</summary><div>${esc(item.answer).replace(/\n/g,'<br>')}</div></details>`).join('');
  else if(meta.key==='news')return hero+globalThis.RawCraftNewsView.render(news,meta.entry?.id);
  else if(meta.key==='shop')content=`<section class="prose panel"><h2>Doładuj portfel gracza RawCraft</h2>${text(configuration.home?.shopDescription)}<p>Kwotę i dostępny bonus sprawdzisz w sklepie po załadowaniu strony. Aby kupić doładowanie bez logowania, podaj nick odbiorcy i adres e-mail. Środki trafią na konto gracza na serwerze.</p><p>Przed zakupem zapoznaj się z <a href="/regulamin">regulaminem</a> oraz <a href="/polityka-prywatnosci">polityką prywatności</a>.</p><noscript><p>Do zalogowania i obsługi płatności wymagany jest JavaScript.</p></noscript></section>`;
  else if(meta.key==='voicechat'){const mod=globalThis.RawCraftVoiceMod;content=`<section class="prose panel"><h2>Pobierz moda Simple Voice Chat</h2><p>Wybierz swoją wersję Minecrafta i plik dla Fabric, NeoForge albo Forge. Plik włóż do folderu mods, uruchom grę z tym dodatkiem, wejdź na dowolny tryb i naciśnij V.</p><ul>${mod.games.map(game=>`<li>Minecraft ${esc(game)}: ${mod.loaders.map(l=>{const item=mod.find(mod.files,game,l.id);return `<a href="${esc(item?item.url:mod.page(game,l.id))}">${esc(l.name)}</a>`;}).join(', ')}</li>`).join('')}</ul></section>`;}
  else if(meta.key==='duels'){const duels=globalThis.RawCraftDuels.about,list=items=>`<ul>${items.map(one=>`<li><strong>${esc(one.title)}</strong>: ${esc(one.about)}</li>`).join('')}</ul>`;content=`<section class="prose panel"><h2>Kategorie walk</h2>${list(duels.categories)}<h2>Mapy</h2>${list(duels.maps)}<h2>Klasy</h2>${list(duels.classes)}<p>Wejdź na serwer, kliknij kompas w Lobby i wybierz Duels. Zestaw dostajesz na czas walki.</p></section>`;}
  else if(meta.key==='modes'){const modes=globalThis.RawCraftModes.modes;content=`<section class="prose panel"><p>Jedno konto i jeden portfel działają we wszystkich trybach.</p><ul><li><a href="/survival">Survival</a>: ${esc(modes.survival.about)}</li><li><a href="/duels">Duels</a>: ${esc(modes.duels.about)}</li></ul><noscript><p>Aktualny stan trybów i liczba graczy wymagają JavaScriptu.</p></noscript></section>`;}
  else if(meta.key==='survival')content=`<section class="prose panel">${globalThis.RawCraftModes.survival.sections.map(one=>`<h2>${esc(one.title)}</h2><p>${esc(one.about)}</p><ul>${one.points.map(point=>'<li>'+esc(point)+'</li>').join('')}</ul>`).join('')}</section>`;
  else if(meta.key==='help')content=`<section class="prose panel">${globalThis.RawCraftModes.help.map(([title,steps])=>`<h2>${esc(title)}</h2><ol>${steps.map(step=>'<li>'+esc(step)+'</li>').join('')}</ol>`).join('')}</section>`;
  else if(meta.key==='contact')content=`<section class="contact-box panel"><h2>Discord RawCraft</h2><p>Pomoc administracji w sprawach gry, konta Minecraft i doładowań portfela.</p><a class="button button-primary" href="/discord" rel="nofollow">Dołącz do Discorda</a><p><a href="/faq">Sprawdź pytania i odpowiedzi</a></p></section>`;
  return hero+'<div class="container page-body">'+content+'</div>';
 }
 function render(input){
  const url=new URL(input,seo.origin),meta=seo.metadata(url,configuration);
  let document=html.replace(/<!-- seo:start -->[\s\S]*?<!-- seo:end -->/,'<!-- seo:start -->\n'+metaHead(meta)+'\n<!-- seo:end -->');
  document=document.replace('<main id="main" tabindex="-1"></main>','<main id="main" tabindex="-1">'+body(url,meta)+'</main>');
  const recovery = activeRecoveryBanner();
  if (recovery) {
    document = document.replace('</head>', '<link rel="stylesheet" href="/recovery-banner.css"><script defer src="/recovery-banner.js"></script></head>');
    document = document.replace('<main id="main"', recovery + '<main id="main"');
  }
  return{html:document,robots:meta.robots};
 }
 const urls=[...seo.routes.map(p=>seo.origin+p),...news.map(n=>seo.origin+'/aktualnosci?post='+encodeURIComponent(n.id))];
 return{render,sitemap:()=>`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(url=>'<url><loc>'+esc(url)+'</loc></url>').join('')}</urlset>`,robots:()=>`User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${seo.origin}/sitemap.xml\n`};
}
