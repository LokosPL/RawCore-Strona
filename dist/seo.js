(()=>{
 'use strict';
 function update(){
  const value=window.RawCraftSeoData.metadata(new URL(location.href),window.RAWCRAFT_CONFIG||{});
  document.title=value.title;
  function meta(attr,key,content){let node=document.head.querySelector(`meta[${attr}="${key}"]`);if(!node){node=document.createElement('meta');node.setAttribute(attr,key);document.head.append(node);}node.content=content;}
  meta('name','description',value.description);meta('name','robots',value.robots);
  for(const [key,content]of Object.entries({'og:type':'website','og:site_name':value.siteName,'og:locale':'pl_PL','og:title':value.title,'og:description':value.description,'og:url':value.canonical,'og:image':value.image,'og:image:secure_url':value.image,'og:image:type':'image/png','og:image:width':'1200','og:image:height':'630','og:image:alt':value.imageAlt}))meta('property',key,content);
  for(const[key,content]of Object.entries({'twitter:card':'summary_large_image','twitter:title':value.title,'twitter:description':value.description,'twitter:image':value.image,'twitter:image:alt':value.imageAlt}))meta('name',key,content);
  let canonical=document.head.querySelector('link[rel="canonical"]');if(!canonical){canonical=document.createElement('link');canonical.rel='canonical';document.head.append(canonical);}canonical.href=value.canonical;
  let data=document.getElementById('seo-jsonld');if(!data){data=document.createElement('script');data.id='seo-jsonld';data.type='application/ld+json';document.head.append(data);}data.textContent=JSON.stringify(value.structured);
 }
 window.RawCraftSeo={update};window.addEventListener('rawcraft:route-ready',update);update();
})();
