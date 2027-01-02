/* Wspolne metadane dokumentu HTTP i nawigacji w przegladarce. */
((root)=>{
 'use strict';
 const origin='https://www.rawcraft.pl',image=origin+'/assets/rawcraft-social-v1.png';
 const routes=['/','/sklep','/regulamin','/faq','/kontakt','/aktualnosci','/tryby','/survival','/rankingi','/pomoc','/plan','/duels','/voicechat','/polityka-prywatnosci'];
 const pages={
  '/':{key:'home',label:'Strona główna',title:'RawCraft.pl — sieć serwerów Minecraft | Survival i Duels',description:'RawCraft to sieć serwerów Minecraft: Survival z działkami i ekonomią, pojedynki Duels, SkyWars i kolejne tryby. Jedno konto i jeden portfel na wszystko.'},
  '/sklep':{key:'shop',label:'Sklep',title:'Sklep RawCraft.pl — doładowania portfela Minecraft',description:'Doładuj portfel gracza RawCraft i wykorzystaj środki w grze. Wybierz kwotę doładowania i sprawdź dostępny bonus.'},
  '/regulamin':{key:'rules',label:'Regulamin',title:'Regulamin serwera Minecraft — RawCraft.pl',description:'Regulamin RawCraft.pl: zasady gry, korzystania ze strony i doładowań portfela. Zapoznaj się z zasadami społeczności serwera Minecraft.'},
  '/faq':{key:'faq',label:'FAQ',title:'FAQ — pytania i odpowiedzi o RawCraft.pl',description:'Jak dołączyć do RawCraft? Sprawdź odpowiedzi na pytania o sieć serwerów Minecraft, logowanie, portfel gracza i doładowania.'},
  '/kontakt':{key:'contact',label:'Kontakt',title:'Kontakt z administracją serwera — RawCraft.pl',description:'Skontaktuj się z administracją RawCraft na Discordzie. Uzyskaj pomoc w sprawach serwera Minecraft, konta gracza i doładowań portfela.'},
  '/tryby':{key:'modes',label:'Tryby',title:'Tryby gry na RawCraft.pl — Survival, Duels i kolejne',description:'Wszystkie tryby sieci RawCraft: które są otwarte, ilu graczy gra teraz, jaka trwa edycja i kiedy startują nowe.'},
  '/survival':{key:'survival',label:'Survival',title:'RawCraft Survival — działki, Otchłań i ekonomia',description:'RawCraft Survival: własna działka z ulepszeniami, Otchłań i End, zlecenia, wydarzenia, skrzynie, przepustka edycyjna i rankingi na serwerze Minecraft.'},
  '/rankingi':{key:'rankings',label:'Rankingi',title:'Rankingi graczy RawCraft.pl — Survival i Duels',description:'Najlepsi gracze sieci RawCraft: działki, pieniądze, walki i odkrywcy Survivala, rankingi Duels oraz podium portfela.'},
  '/pomoc':{key:'help',label:'Pomoc techniczna',title:'Pomoc techniczna — RawCraft.pl',description:'Nie możesz wejść na serwer, nie działa logowanie albo nie doszło doładowanie? Sprawdź, co zrobić krok po kroku.'},
  '/plan':{key:'plan',label:'Plan wydarzeń',title:'Plan wydarzeń na 7 dni — RawCraft.pl',description:'Plan wydarzeń serwera RawCraft: wydarzenia, noce zleceń, rotacje i boosty skupu oraz Otchłań na najbliższy tydzień.'},
  '/duels':{key:'duels',label:'Duels',title:'RawCraft Duels — pojedynki, SkyWars i wyścigi na elytrach',description:'RawCraft Duels: 1v1, 2v2 i każdy na każdego do 8 graczy. Szesnaście kategorii, w tym SkyWars, Wyścig na elytrach, Spleef i Mosty, ranking, klasy i profile.'},
  '/voicechat':{key:'voicechat',label:'Voicechat',title:'Voicechat — mod do rozmów głosem na RawCraft.pl',description:'Pobierz moda Simple Voice Chat na Minecraft od 1.21.6 do najnowszej wersji i zainstaluj go w 5 minut. Rozmawiaj głosem z graczami na RawCraft.'},
  '/aktualnosci':{key:'news',label:'Aktualności',title:'Aktualności i ogłoszenia serwera — RawCraft.pl',description:'Aktualności RawCraft.pl: wiadomości administracji, zmiany i ogłoszenia społeczności serwera Minecraft.'},
  '/polityka-prywatnosci':{key:'privacy',label:'Polityka prywatności',title:'Polityka prywatności — RawCraft.pl',description:'Polityka prywatności RawCraft.pl. Informacje o przetwarzaniu danych podczas korzystania ze strony, konta Minecraft i doładowań portfela.'}
 };
 const published=config=>(config.news||[]).filter(n=>n&&n.published!==false&&typeof n.id==='string'&&typeof n.title==='string');
 function metadata(input,config={}){
  const url=new URL(input.href||input,origin),page=pages[url.pathname]||pages['/'],entry=url.pathname==='/aktualnosci'?published(config).find(n=>n.id===url.searchParams.get('post')):null;
  const canonical=origin+url.pathname+(entry?'?post='+encodeURIComponent(entry.id):'');
  const privateView=url.searchParams.has('zamowienie')||url.searchParams.has('discord');
  const title=entry?entry.title+' — RawCraft.pl':page.title,description=String(entry?.excerpt||page.description).replace(/\s+/g,' ').trim().slice(0,180);
  const website={'@type':'WebSite','@id':origin+'/#website',name:'RawCraft',alternateName:['RawCraft.pl','rawcraft.pl'],url:origin+'/',inLanguage:'pl-PL'};
  const webpage={'@type':'WebPage','@id':canonical+'#webpage',url:canonical,name:title,description,inLanguage:'pl-PL',isPartOf:{'@id':origin+'/#website'},primaryImageOfPage:{'@type':'ImageObject',url:image,width:1200,height:630}};
  const graph=url.pathname==='/'?[website,webpage]:[webpage,{'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'RawCraft',item:origin+'/'},{'@type':'ListItem',position:2,name:page.label,item:origin+url.pathname}]}];
  return{title,description,canonical,image,imageAlt:'Logo RawCraft.pl z zamkiem i wyspami Minecraft',robots:privateView?'noindex, follow':'index, follow, max-image-preview:large',siteName:'RawCraft',label:page.label,key:page.key,entry,structured:{'@context':'https://schema.org','@graph':graph}};
 }
 root.RawCraftSeoData={origin,image,routes,pages,published,metadata};
})(typeof window==='object'?window:globalThis);
