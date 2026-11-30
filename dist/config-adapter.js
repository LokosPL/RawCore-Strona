/* Przekład ustawień właściciela na format używany przez stronę. */
((root) => {
  'use strict';
  const icons={piorun:'bolt',tarcza:'shield',gracze:'users',diament:'diamond',gwiazda:'star',korona:'crown',klucz:'key',skrzynia:'chest',portfel:'wallet'};
  const colors={'złoty':'gold',zloty:'gold',fioletowy:'purple','pomarańczowy':'orange',pomaranczowy:'orange'};
  const list=value=>Array.isArray(value)?value:[];
  const paragraphs=value=>Array.isArray(value)?value:typeof value==='string'?value.trim().split(/\r?\n\s*\r?\n/).map(item=>item.trim()).filter(Boolean):[];
  const lines=value=>Array.isArray(value)?value:typeof value==='string'?value.split(/\r?\n/).map(item=>item.trim()).filter(Boolean):[];
  const yes=(value,fallback=true)=>value===undefined?fallback:value===true||typeof value==='string'&&value.trim().toLowerCase()==='tak';
  const date=value=>typeof value==='string'?value.replace(/^(\d{2})\.(\d{2})\.(\d{4})$/,'$3-$2-$1'):value;
  function slug(value){return String(value||'wpis').toLowerCase().replace(/ł/g,'l').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'wpis';}
  function image(value){
    if(value===undefined||value==='')return 'assets/hero-minecraft-v2.webp';
    if(typeof value!=='string')return value;
    return /^https:\/\//.test(value)||value.startsWith('assets/')?value:'assets/'+value;
  }
  function convert(settings={}){
    if('serverAddress' in settings||'news' in settings)return settings;
    const home=settings.strona_glowna||{};
    const shop=settings.sklep||{};
    const topup=shop.doladowania;
    const titles=settings.podstrony||{};
    const ids=new Set();
    const news=list(settings.aktualnosci).map((item,index)=>{
      if(!item||typeof item!=='object')return item;
      let id=item.link;
      if(id===undefined){const base=slug(item.tytul);id=base;let suffix=2;while(ids.has(id))id=base+'-'+suffix++;}
      ids.add(id);
      const body=paragraphs(item.tekst);
      const first=body[0]||'';
      return {id,published:yes(item.widoczny),date:date(item.data??''),category:item.etykieta??'OGŁOSZENIE',title:item.tytul,
        excerpt:item.krotki_opis??(first.length>150?first.slice(0,147)+'…':first),paragraphs:body,
        image:image(item.grafika),imageAlt:item.opis_grafiki??item.tytul};
    });
    function page(key,title,description){const value=titles[key]||{};return {title:value.tytul??title,description:value.opis??description};}
    return {
      serverName:settings.nazwa_serwera??'RawCraft',serverAddress:settings.adres_serwera??'rawcraft.tasrv.com',addressConfirmed:true,
      minecraftVersion:settings.wersja_minecraft||null,discordUrl:settings.discord||null,contactEmail:settings.email||null,demo:true,
      status:{enabled:yes(settings.licznik_graczy?.wlaczony),edition:settings.typ_serwera??'java',
        port:settings.port_serwera===undefined||typeof settings.port_serwera==='string'&&['auto',''].includes(settings.port_serwera.trim().toLowerCase())?null:settings.port_serwera,
        refreshSeconds:settings.licznik_graczy?.odswiezanie_sekund??60},
      appearance:{discordNeonSeconds:settings.wyglad?.obrot_neonu_sekund??6.5},
      home:{welcome:home.powitanie??'WITAJ NA SERWERZE',modes:Array.isArray(home.tryby)?home.tryby:String(home.tryby??'SURVIVAL | ECONOMY | WIELE WIĘCEJ!').split('|').map(item=>item.trim()).filter(Boolean),
        headline:lines(home.naglowek),highlight:home.wyroznij??'historię',
        description:lines(home.opis),discordButton:home.napis_przycisku??'Dołącz do Discorda',
        shopTitle:lines(shop.naglowek),shopDescription:lines(shop.opis),
        benefits:list(home.zalety).map(item=>item&&({icon:icons[item.ikona]||item.ikona||'star',title:item.tytul,description:item.opis}))},
      topup:topup?{enabled:true,minGrosze:Math.round(topup.od*100),maxGrosze:Math.round(topup.do*100),stepGrosze:Math.round(topup.krok*100),defaultGrosze:Math.round(topup.kwota_startowa*100),bonusFromGrosze:Math.round(topup.bonus_od*100),bonusPercent:topup.bonus_procent,presets:list(topup.szybkie_kwoty).map(value=>Math.round(value*100))}:{enabled:false},
      legal:{ready:yes(settings.dokumenty?.gotowe_do_sprzedazy,false),version:settings.dokumenty?.wersja??'2026-10-24',termsText:paragraphs(settings.regulamin).join('\n\n'),privacyText:paragraphs(settings.polityka_prywatnosci).join('\n\n')},
      privacy:paragraphs(settings.polityka_prywatnosci),news,rules:paragraphs(settings.regulamin),
      products:list(shop.produkty).map(item=>item&&({id:item.kod,name:item.nazwa,category:item.kategoria,price:item.cena,
        icon:icons[item.ikona]||item.ikona||'star',color:colors[item.kolor]||item.kolor||'gold',description:item.opis,features:list(item.korzysci)})),
      faq:list(settings.pytania).map(item=>item&&({group:item.dzial??'Pytania',question:item.pytanie,answer:item.odpowiedz})),
      pages:{shop:page('sklep','Sklep serwera','Rangi, klucze do skrzyń i doładowania portfela.'),
        rules:page('regulamin','Regulamin serwera','Zasady gry i korzystania z serwera RawCraft.'),
        privacy:page('prywatnosc','Polityka prywatności','Informacje o danych osobowych na stronie RawCraft.'),
        faq:page('pytania','Najczęstsze pytania','Wszystko, co warto wiedzieć przed pierwszym wejściem na serwer.'),
        contact:page('kontakt','Kontakt','Pomoc w grze, sprawy sklepu i kontakt z administracją.'),
        news:page('aktualnosci','Aktualności','Ogłoszenia administracji, wydarzenia i zmiany na serwerze.')}
    };
  }
  root.RawCraftSettings={convert};
})(typeof window!=='undefined'?window:globalThis);
