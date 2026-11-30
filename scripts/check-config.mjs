import fs from 'node:fs';
import vm from 'node:vm';
import {resolve} from 'node:path';
import '../dist/doladowania.js';

export function validateConfig(config,root=resolve('dist')) {
  const errors=[];
  const check=(condition,message)=>{if(!condition)errors.push(message);};
  const strings=value=>Array.isArray(value)&&value.every(item=>typeof item==='string');
  const image=value=>{
    if(typeof value!=='string')return false;
    if(/^https:\/\//.test(value)){try{return new URL(value).protocol==='https:';}catch{return false;}}
    return /^assets\/[a-zA-Z0-9/_ .-]+$/.test(value)&&!value.includes('..')&&fs.existsSync(resolve(root,value));
  };
  check(typeof config.serverAddress==='string'&&/^(?:[a-zA-Z0-9.-]+|\[[a-fA-F0-9:]+\])(?::\d{1,5})?$/.test(config.serverAddress),'serverAddress: wpisz sam adres serwera, bez https:// i spacji.');
  const embeddedPort=typeof config.serverAddress==='string'?config.serverAddress.match(/:(\d+)$/):null;
  check(!embeddedPort||(Number(embeddedPort[1])>0&&Number(embeddedPort[1])<=65535),'serverAddress: port musi należeć do zakresu 1–65535.');
  check(typeof config.status?.enabled==='boolean','status.enabled: true lub false.');
  check(config.status?.edition==='java'||config.status?.edition==='bedrock','status.edition: dozwolone "java" lub "bedrock".');
  check(config.status?.port===null||(Number.isInteger(config.status?.port)&&config.status.port>0&&config.status.port<=65535),'status.port: null albo liczba od 1 do 65535.');
  check(Number.isFinite(config.status?.refreshSeconds)&&config.status.refreshSeconds>=60,'status.refreshSeconds: minimum 60 sekund.');
  check(Number.isFinite(config.appearance?.discordNeonSeconds)&&config.appearance.discordNeonSeconds>=2&&config.appearance.discordNeonSeconds<=30,'appearance.discordNeonSeconds: liczba od 2 do 30.');
  check(!config.discordUrl||/^https:\/\/(discord\.gg|discord\.com)\//.test(config.discordUrl),'discordUrl: wklej pełne zaproszenie https://discord.gg/...');
  check(!config.contactEmail||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(config.contactEmail),'contactEmail: prawidłowy e-mail albo null.');
  check(strings(config.rules),'rules: tablica akapitów tekstowych.');
  for(const key of ['modes','description','shopTitle','shopDescription'])check(strings(config.home?.[key]),'home.'+key+': tablica tekstów.');
  check(Array.isArray(config.home?.benefits)&&config.home.benefits.length===4,'home.benefits: zachowaj cztery zalety.');
  for(const key of ['shop','rules','faq','contact','news'])check(typeof config.pages?.[key]?.title==='string'&&typeof config.pages[key].description==='string','pages.'+key+': wymagane title i description.');
  check(Array.isArray(config.news),'news: tablica wpisów.');
  const ids=new Set();
  for(const [index,item] of (Array.isArray(config.news)?config.news:[]).entries()){
    const label='news['+index+']';
    check(item&&typeof item==='object',label+': wpis musi być obiektem.');if(!item)continue;
    check(typeof item.id==='string'&&/^[a-z0-9_-]+$/.test(item.id)&&!ids.has(item.id),label+'.id: unikalny identyfikator, małe litery, cyfry i myślniki.');ids.add(item.id);
    check(typeof item.title==='string'&&item.title.trim().length>0,label+'.title: wpisz tytuł.');
    check(typeof item.published==='boolean',label+'.published: true lub false.');
    check(strings(item.paragraphs),label+'.paragraphs: tablica akapitów.');
    check(image(item.image),label+'.image: brak pliku w dist/assets/ lub nieprawidłowy adres HTTPS.');
    let validDate=item.date==='';
    if(/^\d{4}-\d{2}-\d{2}$/.test(item.date)){const date=new Date(item.date+'T12:00:00Z');validDate=!Number.isNaN(date.getTime())&&date.toISOString().slice(0,10)===item.date;}
    check(validDate,label+'.date: data RRRR-MM-DD albo pusty tekst "".');
  }
  check(Array.isArray(config.products),'products: tablica produktów.');
  if(config.topup?.enabled){
    try {
      globalThis.RawCraftTopups.validate(config.topup);
      globalThis.RawCraftTopups.quote(config.topup.defaultGrosze,config.topup);
      check(Array.isArray(config.topup.presets),'sklep.doladowania.szybkie_kwoty: wpisz listę kwot.');
      for(const amount of config.topup.presets||[])globalThis.RawCraftTopups.quote(amount,config.topup);
    } catch { errors.push('sklep.doladowania: sprawdź zakres, krok, kwotę startową, próg bonusu i szybkie kwoty.'); }
  }
  const productIds=new Set();
  for(const [index,item] of (Array.isArray(config.products)?config.products:[]).entries()){
    const label='products['+index+']';
    check(item&&typeof item==='object',label+': produkt musi być obiektem.');if(!item)continue;
    check(typeof item.id==='string'&&/^[a-z0-9_-]+$/.test(item.id)&&!productIds.has(item.id),label+'.id: niepowtarzalny identyfikator.');productIds.add(item.id);
    check(typeof item.name==='string'&&item.name.trim().length>0,label+'.name: wpisz nazwę.');
    check(typeof item.price==='number'&&Number.isFinite(item.price)&&item.price>=0,label+'.price: nieujemna kwota jako liczba.');
    check(['rangi','klucze','portfel'].includes(item.category),label+'.category: rangi, klucze albo portfel.');
    check(['gold','purple','orange'].includes(item.color),label+'.color: gold, purple albo orange.');
    check(strings(item.features),label+'.features: tablica cech.');
  }
  check(Array.isArray(config.faq)&&config.faq.every(item=>item&&typeof item.question==='string'&&typeof item.answer==='string'),'faq: każde pytanie wymaga question i answer.');
  return errors;
}
export function readSettings(path=resolve('dist/konfiguracja.js')) {
  const context={window:{}};
  vm.runInNewContext(fs.readFileSync(path,'utf8'),context,{timeout:1000,filename:path});
  return context.window.RAWCRAFT_USTAWIENIA||context.window.RAWCRAFT_CONFIG;
}
export function convertSettings(settings){
  const context={window:{}};
  vm.runInNewContext(fs.readFileSync(resolve('dist/config-adapter.js'),'utf8'),context,{timeout:1000});
  return context.window.RawCraftSettings.convert(settings);
}
export function readConfig(path=resolve('dist/konfiguracja.js')) {
  return convertSettings(readSettings(path));
}
export function validateSettings(settings){
  if(!settings||typeof settings!=='object'||Array.isArray(settings))return ['Brak poprawnego obiektu window.RAWCRAFT_USTAWIENIA.'];
  if('serverAddress' in settings||'news' in settings)return validateConfig(settings);
  const errors=[];
  const allowed=new Set(['nazwa_serwera','adres_serwera','discord','email','wersja_minecraft','typ_serwera','port_serwera','aktualnosci','strona_glowna','sklep','regulamin','polityka_prywatnosci','dokumenty','pytania','wyglad','licznik_graczy','podstrony']);
  for(const key of Object.keys(settings))if(!allowed.has(key))errors.push('Nieznane ustawienie „'+key+'”. Sprawdź nazwę po lewej stronie dwukropka.');
  if(typeof settings.adres_serwera!=='string'||!settings.adres_serwera.trim())errors.push('adres_serwera: wpisz adres Minecraft.');
  if(settings.sklep?.doladowania){
    const recharge=settings.sklep.doladowania;
    const keys=['od','do','krok','kwota_startowa','bonus_od','bonus_procent','szybkie_kwoty'];
    for(const key of Object.keys(recharge))if(!keys.includes(key))errors.push('sklep.doladowania: nieznane pole „'+key+'”.');
    for(const key of keys.filter(key=>key!=='szybkie_kwoty'))if(typeof recharge[key]!=='number'||!Number.isFinite(recharge[key])||recharge[key]<0||Math.abs(recharge[key]*100-Math.round(recharge[key]*100))>0.00001)errors.push('sklep.doladowania.'+key+': wpisz poprawną liczbę.');
  }else if(!Array.isArray(settings.sklep?.produkty))errors.push('sklep.doladowania: zachowaj ustawienia doładowań.');
  if(!Array.isArray(settings.pytania))errors.push('pytania: zachowaj listę pytań w nawiasach [ ... ].');
  const validSwitch=value=>value===undefined||typeof value==='boolean'||typeof value==='string'&&['tak','nie'].includes(value.trim().toLowerCase());
  if(!validSwitch(settings.licznik_graczy?.wlaczony))errors.push('licznik_graczy.wlaczony: wpisz "tak" albo "nie".');
  if(!validSwitch(settings.dokumenty?.gotowe_do_sprzedazy))errors.push('dokumenty.gotowe_do_sprzedazy: wpisz "tak" albo "nie".');
  if(settings.dokumenty&&(typeof settings.dokumenty.wersja!=='string'||!settings.dokumenty.wersja.trim()||settings.dokumenty.wersja.length>100))errors.push('dokumenty.wersja: wpisz wersję dokumentów, do 100 znaków.');
  const hasText=value=>typeof value==='string'?!!value.trim():Array.isArray(value)&&value.some(item=>typeof item==='string'&&!!item.trim());
  const saleReady=settings.dokumenty?.gotowe_do_sprzedazy===true||typeof settings.dokumenty?.gotowe_do_sprzedazy==='string'&&settings.dokumenty.gotowe_do_sprzedazy.trim().toLowerCase()==='tak';
  if(saleReady&&(!hasText(settings.polityka_prywatnosci)||!hasText(settings.regulamin)))errors.push('Przed sprzedażą uzupełnij regulamin i polityka_prywatnosci.');
  const articleKeys=new Set(['tytul','tekst','data','widoczny','krotki_opis','grafika','opis_grafiki','etykieta','link']);
  if(!Array.isArray(settings.aktualnosci))errors.push('aktualnosci: zachowaj listę w nawiasach [ ... ].');
  for(const [index,item] of (Array.isArray(settings.aktualnosci)?settings.aktualnosci:[]).entries()){
    if(!item||typeof item!=='object'){errors.push('aktualnosci['+index+']: wpis musi być pomiędzy { ... }.');continue;}
    for(const key of Object.keys(item))if(!articleKeys.has(key))errors.push('aktualnosci['+index+']: nieznane pole „'+key+'”.');
    if(!validSwitch(item.widoczny))errors.push('aktualnosci['+index+'].widoczny: wpisz "tak" albo "nie".');
    if(!(typeof item.tekst==='string'&&item.tekst.trim()||Array.isArray(item.tekst)&&item.tekst.length&&item.tekst.every(text=>typeof text==='string')))errors.push('aktualnosci['+index+'].tekst: wpisz treść wiadomości.');
  }
  const paths={serverAddress:'adres_serwera',edition:'typ_serwera',serverName:'nazwa_serwera',discordUrl:'discord',contactEmail:'email',
    'status.enabled':'licznik_graczy.wlaczony','status.port':'port_serwera','status.refreshSeconds':'licznik_graczy.odswiezanie_sekund',
    'status.edition':'typ_serwera','appearance.discordNeonSeconds':'wyglad.obrot_neonu_sekund','home.modes':'strona_glowna.tryby',
    'home.description':'strona_glowna.opis','home.shopTitle':'sklep.naglowek','home.shopDescription':'sklep.opis','home.benefits':'strona_glowna.zalety',
    rules:'regulamin',news:'aktualnosci',products:'sklep.produkty',faq:'pytania',pages:'podstrony',
    '.published':'.widoczny','.paragraphs':'.tekst','.image':'.grafika','.title':'.tytul','.date':'.data','.id':'.link',
    '.name':'.nazwa','.price':'.cena','.category':'.kategoria','.color':'.kolor','.features':'.korzysci'};
  const translated=validateConfig(convertSettings(settings)).map(message=>{
    message=message.replace(/^(products\[\d+\])\.id:/,'$1.kod:');
    for(const [from,to] of Object.entries(paths).sort((a,b)=>b[0].length-a[0].length))message=message.replaceAll(from,to);
    return message.replace('data RRRR-MM-DD','data DD.MM.RRRR lub RRRR-MM-DD').replace('gold, purple albo orange','złoty, fioletowy albo pomarańczowy').replace('wymagane title i description','wymagane tytul i opis').replace('wymaga question i answer','wymaga pytanie i odpowiedz');
  });
  return [...errors,...translated];
}
if(process.argv[1]&&resolve(process.argv[1])===resolve(import.meta.filename)){
  try{
    const settings=readSettings();
    const errors=validateSettings(settings);
    if(errors.length){console.error('Popraw konfigurację:\n'+errors.map(error=>'• '+error).join('\n'));process.exitCode=1;}
    else{const config=convertSettings(settings);console.log('Konfiguracja poprawna. Widoczne aktualności: '+config.news.filter(item=>item.published).length+'. Serwer: '+config.serverAddress+' ('+config.status.edition+').');}
  }catch(error){console.error('Nie można odczytać konfiguracji. Sprawdź przecinki, cudzysłowy i nawiasy.\n'+error.message);process.exitCode=1;}
}
