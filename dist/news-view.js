/* Wspólny układ aktualności dla dokumentu HTML i nawigacji na stronie. */
((root)=>{
 'use strict';
 const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const arrow='<svg class="icon news-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-5-5 5 5-5 5"/></svg>';
 const paragraphs=item=>(Array.isArray(item.paragraphs)?item.paragraphs:[]).filter(p=>typeof p==='string');
 const address=item=>'/aktualnosci?post='+encodeURIComponent(item.id);
 function settings(item){const a=item.appearance||{},e=item.engagement||{};return{appearance:{accent:['gold','emerald','blue','violet'].includes(a.accent)?a.accent:'gold',cover:a.cover==='compact'?'compact':'panorama',badge:['important','new'].includes(a.badge)?a.badge:'none',featured:a.featured===true},engagement:{likes:e.likes!==false,comments:e.comments!==false}};}
 const wide=item=>/(^|\/)(promocje|banery)\//.test(typeof item.image==='string'?item.image:'');
 const decoration=item=>{const a=settings(item).appearance;return' news-accent-'+a.accent+' news-cover-'+a.cover+(a.featured?' news-featured':'')+(wide(item)?' news-banner':'');};
 const badge=item=>{const a=settings(item).appearance;return a.badge!=='none'?'<span class="news-custom-badge">'+(a.badge==='important'?'Ważne':'Nowość')+'</span>':a.featured?'<span class="news-custom-badge">Wyróżnione</span>':'';};
 function inline(value){return esc(value).replace(/\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|`([^`\n]+)`/g,(_,bold,italic,code)=>bold?'<strong>'+bold+'</strong>':italic?'<em>'+italic+'</em>':'<code>'+code+'</code>');}
 function formatBody(items){return(Array.isArray(items)?items:[]).filter(p=>typeof p==='string').map(p=>{const lines=p.split(/\r?\n/);if(lines.every(line=>/^[-*] /.test(line)))return'<ul>'+lines.map(line=>'<li>'+inline(line.slice(2))+'</li>').join('')+'</ul>';const heading=p.match(/^(#{2,3})\s+([^\n]+)$/);if(heading)return'<h'+(heading[1].length+1)+'>'+inline(heading[2])+'</h'+(heading[1].length+1)+'>';if(lines.every(line=>line.startsWith('> ')))return'<blockquote>'+lines.map(line=>inline(line.slice(2))).join('<br>')+'</blockquote>';return'<p>'+lines.map(inline).join('<br>')+'</p>';}).join('');}
 function image(item){
  const value=typeof item.image==='string'?item.image:'';
  if(/^assets\/[a-zA-Z0-9/_ .-]+$/.test(value)&&!value.includes('..'))return value;
  try{const url=new URL(value);if(url.protocol==='https:')return url.href;}catch{}
  return '/assets/hero-minecraft-v2.webp';
 }
 function excerpt(item){
  const source=String(item.excerpt||paragraphs(item).find(p=>p.trim())||'').replace(/\s+/g,' ').trim(),points=Array.from(source);
  if(points.length<=230)return source;
  const start=points.slice(0,230).join(''),space=start.lastIndexOf(' ');
  return (space>160?start.slice(0,space):start).replace(/[.,;:!\s]+$/,'')+'…';
 }
 function meta(item,mark=''){
  let date='';
  if(/^\d{4}-\d{2}-\d{2}$/.test(item.date||'')){
   const value=new Date(item.date+'T12:00:00');
   if(!Number.isNaN(value.getTime()))date='<time datetime="'+esc(item.date)+'">'+new Intl.DateTimeFormat('pl-PL',{day:'numeric',month:'long',year:'numeric'}).format(value)+'</time>';
  }
  return '<div class="article-meta"><span class="eyebrow">'+esc(item.category||'OGŁOSZENIE')+'</span>'+mark+date+'</div>';
 }
 function teaser(item,index){
  const url=esc(address(item));
  return '<article class="article-card panel news-teaser'+decoration(item)+'"><a class="article-art article-image" href="'+url+'" aria-label="Przeczytaj: '+esc(item.title)+'"><img src="'+esc(image(item))+'" alt="'+esc(item.imageAlt||item.title)+'" loading="'+(index?'lazy':'eager')+'" decoding="async">'+'</a><div class="article-copy">'+meta(item,badge(item))+'<h2><a href="'+url+'">'+esc(item.title)+'</a></h2><p class="news-excerpt">'+esc(excerpt(item))+'</p><div class="news-card-footer"><a class="news-read-link" href="'+url+'" aria-label="Czytaj aktualność: '+esc(item.title)+'">Czytaj aktualność '+arrow+'</a>'+stats(item)+'</div></div></article>';
 }
 function stats(item,detail=false){const e=settings(item).engagement;if(!e.likes&&!e.comments)return'';const symbols={likes:'<path d="M20.5 5.5a5 5 0 0 0-7 0L12 7l-1.5-1.5a5 5 0 0 0-7 7L12 21l8.5-8.5a5 5 0 0 0 0-7Z"/>',comments:'<path d="M21 11.5a8.5 8.5 0 0 1-12.5 7.7L3 21l1.8-5.5A8.5 8.5 0 1 1 21 11.5Z"/>'};return'<div class="news-stats'+(detail?' news-stats-detail':'')+'" data-news-stats="'+esc(item.id)+'" aria-label="Aktywność pod ogłoszeniem">'+[['likes',e.likes,'Polubienia'],['comments',e.comments,'Komentarze']].filter(([,on])=>on).map(([key,,label])=>'<a href="'+(detail?'#news-discussion':esc(address(item)))+'" class="news-stat" data-stat-kind="'+key+'" aria-label="'+label+'"><svg viewBox="0 0 24 24" aria-hidden="true">'+symbols[key]+'</svg><b data-stat-value>—</b><span>'+label+'</span></a>').join('')+'</div>';}
 function detail(item){
  const e=settings(item).engagement;
  const back='<a class="news-back" href="/aktualnosci">'+arrow+'<span>Wszystkie aktualności</span></a>';
  const discussion=e.likes||e.comments?'<div id="news-discussion" class="news-interactions" data-news-community="'+esc(item.id)+'" aria-label="Polubienia i komentarze"><div class="news-article-footer">'+back+'<span class="news-social-loading" role="status">Wczytujemy reakcje…</span></div><noscript>Włącz JavaScript, aby korzystać z komentarzy.</noscript></div>':'<div class="news-article-footer">'+back+'</div>';
  return back+'<article class="article-card panel news-reading'+decoration(item)+'"><div class="article-art article-image"><img src="'+esc(image(item))+'" alt="'+esc(item.imageAlt||item.title)+'" loading="eager" decoding="async">'+'</div><div class="article-copy">'+meta(item,badge(item))+'<h2>'+esc(item.title)+'</h2>'+stats(item,true)+'<div class="news-article-text">'+formatBody(paragraphs(item))+'</div>'+discussion+'</div></article>';
 }
 function render(entries,selected){
  const items=(Array.isArray(entries)?entries:[]).filter(item=>item&&item.published!==false&&typeof item.id==='string'&&typeof item.title==='string'),entry=items.find(item=>item.id===selected);
  return '<div class="container page-body news-list '+(entry?'news-detail':'news-index')+'">'+(entry?detail(entry):items.length?items.map(teaser).join(''):'<div class="news-empty panel"><h2>Nowe wieści już wkrótce</h2><p>Tutaj pojawią się ogłoszenia administracji i nowości z serwera.</p></div>')+'</div>';
 }
 if(typeof document==='object'&&document.addEventListener)document.addEventListener('load',event=>{const img=event.target;if(!img||img.tagName!=='IMG'||!img.closest)return;const art=img.closest('.article-image'),card=art&&art.closest('.article-card');if(card&&img.naturalHeight&&img.naturalWidth/img.naturalHeight>=2.2)card.classList.add('news-banner');},true);
 root.RawCraftNewsView={render,settings,formatBody};
})(typeof window==='object'?window:globalThis);
