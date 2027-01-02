const config = window.RAWCRAFT_CONFIG;
const paths = {
  home:'<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-8h6v8"/>',
  chest:'<path d="M3 10h18v11H3zM3 10V6l3-3h12l3 3v4M3 15h7m4 0h7"/><path d="M10 12h4v6h-4zM7 3v7m10-7v7"/>',
  scroll:'<path d="M7 3h13v15a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-2h14v2a3 3 0 0 0 3 3M7 16V6a3 3 0 0 0-6 0h6M11 7h5m-5 4h5"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4.5 1.5c-1 .7-2 1-2 2.5m0 3h.01"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
  user:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-3a8 8 0 0 1 16 0v3z"/>',
  chevron:'<path d="m7 10 5 5 5-5"/>',
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  users:'<circle cx="9" cy="7" r="3"/><path d="M2 21v-3a7 7 0 0 1 14 0v3zM16 4a3 3 0 0 1 0 6m2 3a6 6 0 0 1 4 6v2"/>',
  play:'<path d="m7 3 14 9-14 9z" fill="currentColor" stroke="none"/>',
  copy:'<rect x="8" y="7" width="12" height="14" rx="2"/><path d="M15 7V3H3v14h5"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  star:'<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="currentColor" fill-opacity=".12"/>',
  key:'<circle cx="16" cy="7" r="5"/><path d="m12 11-9 9 2 2 3-3-1-2 2-2 2 1 3-3M16 6h.01"/>',
  link:'<path d="m10 13 4-4M8.5 15.5 6.7 17.3a3.5 3.5 0 0 1-5-5l4-4a3.5 3.5 0 0 1 5 0M15.5 8.5l1.8-1.8a3.5 3.5 0 0 0-5-5l-4 4a3.5 3.5 0 0 0 0 5" transform="translate(2 2)"/>',
  arrow:'<path d="M4 12h16m-5-5 5 5-5 5"/>',
  bolt:'<path d="m13 2-9 12h7l-1 8 10-13h-8z" fill="currentColor" fill-opacity=".12"/>',
  shield:'<path d="m12 2 9 4v6c0 6-9 10-9 10S3 18 3 12V6z"/><path d="m8 12 3 3 5-6"/>',
  diamond:'<path d="m2 8 4-5h12l4 5-10 14zM2 8h20M7 3l5 19 5-19"/>',
  wallet:'<path d="M20 6H4a2 2 0 0 1 0-4h13v4M3 6v15h18V7"/><path d="M21 11h-7v6h7M17 14h.01"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4M12 14v3"/>',
  discord:'<path d="M8 5 4 6c-2 3-3 7-3 10 2 2 4 3 6 3l1-2m8-12 4 1c2 3 3 7 3 10-2 2-4 3-6 3l-1-2M7 6c3-1 7-1 10 0M6 16c4 2 8 2 12 0"/><circle cx="8.5" cy="12" r="1.5" fill="currentColor"/><circle cx="15.5" cy="12" r="1.5" fill="currentColor"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  cart:'<path d="M2 3h3l3 13h11l3-9H6M8 20h.01M18 20h.01"/><circle cx="8" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>',
  trash:'<path d="M3 6h18M8 6V3h8v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>',
  crown:'<path d="m2 5 5 5 5-8 5 8 5-5-3 15H5zM5 16h14"/>',
};
const icon = name => window.RawCraftSprites?.[name] || `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${paths[name] || paths.info}</svg>`;
function hydrateIcons(root=document) { root.querySelectorAll('[data-icon]').forEach(el => { el.outerHTML=icon(el.dataset.icon); }); }
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const currencyFormat=new Intl.NumberFormat('pl-PL',{style:'currency',currency:'PLN'});
const money = number => currencyFormat.format(number);
const readStored = (key,fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const saveStored = (key,value) => { try { localStorage.setItem(key,JSON.stringify(value)); } catch { /* Profil działa też bez pamięci przeglądarki. */ } };

let topupAmount=readStored('rawcraft-topup-amount',config.topup.defaultGrosze);
try{window.RawCraftTopups.quote(topupAmount,config.topup);}catch{topupAmount=config.topup.defaultGrosze;}
// Link z gry (/sklep?nick=Nick&kwota=50): kwota i nick są już wpisane, gracz tylko je sprawdza.
const gameLink=window.RawCraftTopups.gameLink(location.search,config.topup);
if(gameLink.amountGrosze)topupAmount=gameLink.amountGrosze;
const shopConsents={documents:false,immediate:false};
window.RawCraftShop=Object.freeze({getQuote:()=>window.RawCraftTopups.quote(topupAmount,config.topup),getConsents:()=>({...shopConsents,version:config.legal.version}),clearConsents});
// ---- Wallet promotion from the Lobby (/lobby promocja): banner, ribbon and ×N in every top-up view ----
let promotion=window.RawCraftAccount?.promotion?.()||null;
const promoHex=value=>'#'+Number(value).toString(16).padStart(6,'0');
const promoStyle=p=>`--promo-from:${promoHex(p.from)};--promo-to:${promoHex(p.to)}`;
const promoEmblem=(p,cls)=>window.RawCraftPromoTheme?.emblem(p,cls)||icon('bolt');
const promoTheme=p=>window.RawCraftPromoTheme?.theme(p)||'';
const promoBoost=p=>window.RawCraftTopups?.boostLabel(p)||'×'+p.multiplier;
const promoFlat=p=>!!(p&&p.flat);
const promoWorth=p=>window.RawCraftTopups?.boostSentence(p)||promoBoost(p)+' wartości doładowania';
function promoActive(){return promotion&&promotion.until>Date.now()?promotion:null;}
function promoEnds(p){return new Date(p.until).toLocaleString('pl-PL',{weekday:'short',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});}
function promoLeft(p){let s=Math.max(0,Math.floor((p.until-Date.now())/1000));const d=Math.floor(s/86400);s%=86400;const h=Math.floor(s/3600);s%=3600;const m=Math.floor(s/60),sec=String(s%60).padStart(2,'0');return d?`${d} d ${h} h ${m} min`:h?`${h} h ${m} min ${sec} s`:`${m} min ${sec} s`;}
function promoParts(p){let s=Math.max(0,Math.floor((p.until-Date.now())/1000));const d=Math.floor(s/86400);s%=86400;return {d,h:Math.floor(s/3600),m:Math.floor(s%3600/60),s:s%60};}
function promoClock(p){const t=promoParts(p),pad=v=>String(v).padStart(2,'0');const cell=(key,value,label)=>`<span class="promo-clock-cell"><b data-clock="${key}">${value}</b><i>${label}</i></span>`;return `<span class="promo-clock" data-promo-clock role="timer" aria-label="Do końca promocji ${promoLeft(p)}">${t.d?cell('d',t.d,'dni'):''}${cell('h',pad(t.h),'godz')}${cell('m',pad(t.m),'min')}${cell('s',pad(t.s),'sek')}</span>`;}
function tickClocks(p){const t=promoParts(p),pad=v=>String(v).padStart(2,'0');document.querySelectorAll('[data-promo-clock]').forEach(el=>{for(const [k,v] of [['d',t.d],['h',pad(t.h)],['m',pad(t.m)],['s',pad(t.s)]]){const cell=el.querySelector(`[data-clock="${k}"]`);if(cell&&cell.textContent!==String(v)){cell.textContent=v;cell.classList.remove('tick');void cell.offsetWidth;cell.classList.add('tick');}}if(t.s===0)el.setAttribute('aria-label','Do końca promocji '+promoLeft(p));});}
/** Home page: the shop banner turns into the promotion card while a Lobby promotion is live. */
function homePromo(){
  const copy=document.querySelector('.shop-banner-copy');if(!copy)return;
  const banner=copy.closest('.shop-banner'),p=promoActive();
  copy.querySelector('.home-promo')?.remove();banner.classList.toggle('has-promotion',!!p);
  if(!p){banner.removeAttribute('style');banner._promoField?.stop();banner._promoField=null;delete banner.dataset.promoTheme;return;}
  banner.setAttribute('style',promoStyle(p));
  let example='';try{const q=topupView(window.RawCraftTopups.quote(10000,config.topup));example=`Wpłacasz <b>${money(q.amountGrosze/100)}</b> → na portfel <b class="promo-gradient">${money(q.totalCreditGrosze/100)}</b>`;}catch{}
  const box=document.createElement('div');box.className='home-promo';
  box.innerHTML=`<span class="promo-chip">${promoEmblem(p)} ${esc(p.label)} ${esc(promoBoost(p))}</span><p>${example}</p>${promoClock(p)}`;
  const title=copy.querySelector('h2');if(title)title.after(box);else copy.prepend(box);
  banner.dataset.promoTheme=promoTheme(p);window.RawCraftPromoTheme?.attach(banner,p);
}
function topupView(base){return window.RawCraftTopups.promote(base,promoActive());}
function promoBanner(){
  const p=promoActive();if(!p)return '';
  let shown;try{shown=topupView(window.RawCraftTopups.quote(topupAmount,config.topup));}catch{}
  return `<section class="promo-banner" data-promo-theme="${promoTheme(p)}" style="${promoStyle(p)}" aria-label="Promocja ${esc(p.label)}"><span class="promo-banner-glow" aria-hidden="true"></span><span class="promo-banner-mark" aria-hidden="true">${window.RawCraftPromoTheme?.emblem(p)||''}</span><div class="promo-banner-main"><span class="promo-eyebrow">${promoEmblem(p)} PROMOCJA TRWA</span><strong class="promo-gradient promo-title">${esc(p.label)}</strong><p><b class="promo-gradient promo-multiplier">${esc(promoBoost(p))}</b> ${promoFlat(p)?'do każdego doładowania od '+esc(money(p.min/100)):'wartości każdego doładowania portfela'}.${shown?` Wpłacasz <b>${money(shown.amountGrosze/100)}</b>, na portfel trafia <b class="promo-gradient" data-promo-example>${money(shown.totalCreditGrosze/100)}</b>.`:''}</p></div><div class="promo-banner-clock"><span>Kończy się za</span>${promoClock(p)}<small>do ${esc(promoEnds(p))}</small></div></section>`;
}
function promoChip(p){return p?`<span class="promo-chip" style="${promoStyle(p)}">${esc(p.label)} ${esc(promoBoost(p))}</span>`:'';}
function promoNote(quote){
  const p=quote?.promotion;if(!p)return '';
  const regular=quote.bonusGrosze?` Stały bonus ${config.topup.bonusPercent}% jest już w tej kwocie.`:'';
  return `<span class="promo-gradient">${esc(p.label)}</span>: ${esc(promoWorth(p))}, do ${esc(promoEnds(p))}.${promoFlat(p)?'':regular}`;
}
function bonusCallout(quote){
  const p=quote?.promotion;
  if(p)return `<span class="topup-bonus-icon">${icon('nova-bonus')}</span><div><strong><span class="promo-gradient">${esc(p.label)}</span> · ${esc(promoBoost(p))} do portfela</strong><p>Na portfel trafi ${money(quote.totalCreditGrosze/100)} za ${money(quote.amountGrosze/100)}. Promocja kończy się za <b data-promo-left>${promoLeft(p)}</b>.</p></div><span class="topup-bonus-tag promo-tag">PROMOCJA ${esc(promoBoost(p))}</span>`;
  return `<span class="topup-bonus-icon">${icon('nova-bonus')}</span><div><strong>+${config.topup.bonusPercent}% do portfela</strong><p data-bonus-message>${bonusMessage(quote)}</p></div><span class="topup-bonus-tag" data-bonus-tag>${quote.bonusGrosze?'BONUS AKTYWNY':'OD '+money(config.topup.bonusFromGrosze/100).replace(',00','')}</span>`;
}
const promoDismissKey=p=>'rawcraft-promo-hidden:'+p.id+':'+p.until;
function promoRibbon(){
  let ribbon=document.querySelector('.promo-ribbon');const p=promoActive();
  let hidden=false;try{hidden=!!p&&sessionStorage.getItem(promoDismissKey(p))==='1';}catch{}
  if(!p||hidden||location.pathname==='/sklep'){ribbon?.remove();return;}
  if(!ribbon){ribbon=document.createElement('aside');ribbon.className='promo-ribbon';document.body.append(ribbon);}
  ribbon.setAttribute('style',promoStyle(p));ribbon.setAttribute('aria-label',`Promocja ${p.label}: ${promoWorth(p)}`);
  ribbon.innerHTML=`<a class="promo-ribbon-inner" href="/sklep"><span class="promo-ribbon-emblem">${promoEmblem(p)}</span><span class="promo-gradient promo-ribbon-title">${esc(p.label)}</span><span class="promo-ribbon-text"><b class="promo-gradient">${esc(promoBoost(p))}</b> ${promoFlat(p)?'od '+esc(money(p.min/100)):'wartości doładowania'}</span><span class="promo-ribbon-left">jeszcze <b data-promo-left>${promoLeft(p)}</b></span><span class="promo-ribbon-cta">Doładuj ${icon('arrow')}</span></a><button type="button" class="promo-ribbon-close" data-promo-dismiss aria-label="Ukryj pasek promocji">${icon('close')}</button>`;
  ribbon.querySelector('[data-promo-dismiss]').addEventListener('click',()=>{try{sessionStorage.setItem(promoDismissKey(p),'1');}catch{}ribbon.remove();});
}
function refreshPromotionViews(){
  promoRibbon();homePromo();
  const slot=document.querySelector('[data-promo-banner]');
  if(slot){slot.innerHTML=promoBanner();updateTopupUI(null);const banner=slot.querySelector('.promo-banner');if(banner)window.RawCraftPromoTheme?.attach(banner,promoActive());}
}
window.addEventListener('rawcraft:promotion',event=>{
  const next=event.detail||null;
  if(JSON.stringify(next)===JSON.stringify(promotion))return;
  promotion=next;refreshPromotionViews();
});
window.addEventListener('rawcraft:route-ready',()=>{promoRibbon();homePromo();const banner=document.querySelector('[data-promo-banner] .promo-banner');if(banner&&!banner._promoField)window.RawCraftPromoTheme?.attach(banner,promoActive());});
setInterval(()=>{
  if(!promotion)return;
  if(!promoActive()){promotion=null;refreshPromotionViews();return;}
  const left=promoLeft(promotion);document.querySelectorAll('[data-promo-left]').forEach(el=>{el.textContent=left;});tickClocks(promotion);
},1000);

const main=document.querySelector('main');
const modal=document.querySelector('#modal');
const modalContent=document.querySelector('#modal-content');
let activeRoute='home';
let toastTimer;
function toast(message){const el=document.querySelector('.toast');el.textContent=message;el.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),3500);}
function pageArt(key){const assets={shop:'podstrona-sklep-v1.webp',rules:'podstrona-regulamin-v1.webp',privacy:'podstrona-regulamin-v1.webp',faq:'podstrona-faq-v1.webp',contact:'podstrona-kontakt-v1.webp',voice:'podstrona-kontakt-v1.webp',rankings:'podstrona-sklep-v1.webp',modes:'hero-minecraft-v2.webp',survival:'ogloszenie-nowy-sezon-v1.webp',help:'podstrona-faq-v1.webp',duels:'duels/podstrona-v1.webp'};return `<div class="page-hero-art art-preparing" aria-hidden="true"><img src="assets/${assets[key]||'hero-minecraft-v2.webp'}" alt="" width="2172" height="724" decoding="async" fetchpriority="high"></div>`;}
function pageHero(crumb,title,description){const key={Sklep:'shop',Regulamin:'rules',FAQ:'faq',Kontakt:'contact','Aktualności':'news','Polityka prywatności':'privacy',Rankingi:'rankings','Czat głosowy':'voice',Duels:'duels',Tryby:'modes',Survival:'survival','Pomoc techniczna':'help'}[crumb];const page=config.pages[key];if(page){title=esc(page.title||title);description=page.description||description;}return `<section class="page-hero page-hero--${key||'other'}">${pageArt(key)}<div class="container"><div class="breadcrumbs"><a href="/">Strona główna</a><span>/</span>${crumb}</div><h1>${title}</h1><p>${esc(description)}</p></div></section>`;}
const notice=text=>`<div class="notice">${icon('info')}<span>${text}</span></div>`;
function updateProfile(){document.querySelectorAll('[data-server-address]').forEach(el=>el.textContent=config.connectionAddress);window.RawCraftAccount?.render();}
function shop(){
  const page=config.pages.shop, policy=config.topup;
  try{window.RawCraftTopups.quote(topupAmount,policy);}catch{topupAmount=policy.defaultGrosze;}
  const quote=topupView(window.RawCraftTopups.quote(topupAmount,policy)),promo=quote.promotion;
  const amount=topupAmount/100;
  const percent=(topupAmount-policy.minGrosze)/(policy.maxGrosze-policy.minGrosze)*100;
  return `<div class="shop-page topup-page">
    <section class="page-hero shop-hero">${pageArt('shop')}<div class="container shop-hero-inner"><div class="shop-hero-copy"><div class="breadcrumbs"><a href="/">Strona główna</a><span>/</span>Sklep</div><span class="shop-eyebrow">PORTFEL · RAWCRAFT</span><h1>${esc(page.title)}</h1><p>${esc(page.description)}</p><ol class="shop-steps" aria-label="Jak doładować portfel"><li><span>1</span>Wybierz kwotę</li><li><span>2</span>Opłać doładowanie</li><li><span>3</span>Korzystaj w grze</li></ol></div></div></section>
    <div class="container page-body shop-body">
      <div data-promo-banner>${promoBanner()}</div>
      <div class="topup-layout">
        <section class="topup-selector panel" aria-labelledby="topup-title"><div class="topup-heading"><span class="topup-symbol">${icon('nova-wallet')}</span><div><span class="shop-eyebrow">TWOJA NASTĘPNA PRZYGODA</span><h2 id="topup-title">Ile chcesz doładować?</h2></div></div><form id="shop-customer" class="shop-customer" aria-label="Dane odbiorcy doładowania" novalidate><div class="shop-customer-fields"><label for="shop-nickname">Nick<span class="shop-customer-input"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3h8v8H8zM5 21v-6h14v6M9 15v6m6-6v6"/></svg><input id="shop-nickname" class="input" name="nickname" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" minlength="3" maxlength="16" placeholder="Twój nick w Minecraft" required aria-invalid="false" aria-describedby="shop-customer-feedback"></span></label><label for="shop-email">Adres e-mail<span class="shop-customer-input"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/></svg><input id="shop-email" class="input" name="email" type="email" autocomplete="email" maxlength="254" placeholder="twoj@email.pl" required aria-invalid="false" aria-describedby="shop-customer-feedback"></span></label></div><div id="shop-customer-feedback" role="status"></div></form>
          <div class="topup-amount-row"><label for="topup-amount">Kwota doładowania</label><div class="topup-number-wrap"><input id="topup-amount" type="number" min="${policy.minGrosze/100}" max="${policy.maxGrosze/100}" step="${policy.stepGrosze/100}" value="${amount}" inputmode="decimal" aria-describedby="topup-error"><span>zł</span></div></div>
          <div class="topup-range-wrap"><input id="topup-range" class="topup-range" type="range" min="${policy.minGrosze/100}" max="${policy.maxGrosze/100}" step="${policy.stepGrosze/100}" value="${amount}" style="--range-fill:${percent}%" aria-label="Kwota doładowania" aria-valuetext="${money(amount)}"><div class="topup-range-labels"><span>${money(policy.minGrosze/100)}</span><span>${money(policy.maxGrosze/100)}</span></div></div>
          <div class="topup-presets" role="group" aria-label="Szybki wybór kwoty">${policy.presets.map(value=>`<button type="button" data-topup-preset="${value}" aria-pressed="${value===topupAmount}"><span>${money(value/100).replace(',00','')}</span><small data-preset-credit>${presetCredit(value)}</small></button>`).join('')}</div>
          <p id="topup-error" class="topup-error" role="status"></p>
          <div class="topup-bonus-callout ${quote.bonusGrosze||promo?'has-bonus':''} ${promo?'has-promotion':''}" data-bonus-callout ${promo?`style="${promoStyle(promo)}"`:''}>${bonusCallout(quote)}</div>
        </section>
        <aside class="topup-summary panel" aria-labelledby="topup-summary-title"><span class="shop-eyebrow">TWOJE DOŁADOWANIE</span><h2 id="topup-summary-title">Więcej na Twoim koncie</h2><div class="topup-total-visual"><span class="topup-total-glow"></span>${window.RawCraftCoins?.markup(quote.amountGrosze,policy.maxGrosze)||icon('wallet')}<span>Na Twój portfel trafi</span><strong data-topup-total class="${promo?'promo-gradient':''}" ${promo?`style="${promoStyle(promo)}"`:''}>${money(quote.totalCreditGrosze/100)}</strong></div><dl class="topup-breakdown"><div><dt>Twoja wpłata</dt><dd data-topup-paid>${money(quote.amountGrosze/100)}</dd></div><div class="topup-bonus-line"><dt>Bonus do portfela<span data-promo-chip>${promoChip(promo)}</span></dt><dd data-topup-bonus>+${money(quote.walletBonusGrosze/100)}</dd></div></dl><p class="topup-promo-note" data-promo-note ${promo?`style="${promoStyle(promo)}"`:'hidden'}>${promoNote(quote)}</p>${purchaseConsents()}<button type="button" class="button button-primary topup-submit" data-action="topup">Doładuj portfel ${icon('arrow')}</button><p class="topup-payment-note">Płatność przez <strong>PayByLink</strong></p></aside>
      </div>
      <section class="mode-section panel shop-modes" data-shop-modes aria-labelledby="shop-modes">${window.RawCraftModesPage?.shopBody()||''}</section>
      <section class="topup-explainer" aria-label="Jak działa portfel"><div>${icon('nova-player')}<div><h3>Twoje konto z gry</h3><p>Doładowanie trafi na konto Minecraft o podanym nicku.</p></div></div><div>${icon('nova-wallet')}<div><h3>Środki na serwerze</h3><p>Po potwierdzeniu wpłaty środki automatycznie trafią do Twojego portfela.</p></div></div><div>${icon('nova-bonus')}<div><h3>Bonus od ${money(policy.bonusFromGrosze/100).replace(',00','')}</h3><p>Otrzymujesz ${policy.bonusPercent}% dodatkowych środków do wykorzystania w grze.</p></div></div></section>
    </div></div>`;
}
function purchaseConsents(){return `<fieldset class="checkout-agreements"><legend>Oświadczenia przed doładowaniem</legend><label class="purchase-consent"><input type="checkbox" data-consent="documents" aria-describedby="topup-consent-error" ${shopConsents.documents?'checked':''}><span>Akceptuję <a href="/regulamin" target="_blank" rel="noopener">regulamin</a> i potwierdzam zapoznanie się z <a href="/polityka-prywatnosci" target="_blank" rel="noopener">polityką prywatności</a>. Mam ukończone 18 lat albo zgodę rodzica lub opiekuna na to doładowanie.</span></label><label class="purchase-consent"><input type="checkbox" data-consent="immediate" aria-describedby="topup-consent-error" ${shopConsents.immediate?'checked':''}><span>${esc(window.RawCraftTopups.consentCopy.immediate)}</span></label></fieldset><div id="topup-consent-error" role="alert"></div>`;}
function consentError(){if(!shopConsents.documents)return 'Zaakceptuj regulamin i potwierdź zapoznanie się z polityką prywatności.';if(!shopConsents.immediate)return 'Zaznacz, że chcesz otrzymać doładowanie od razu i znasz zasady zwrotów.';return '';}
function syncConsents(){document.querySelectorAll('[data-consent]').forEach(input=>{input.checked=!!shopConsents[input.dataset.consent];input.setAttribute('aria-invalid','false');});const message=document.querySelector('#topup-consent-error');if(message)message.innerHTML='';}
function clearConsents(){shopConsents.documents=false;shopConsents.immediate=false;syncConsents();}

function bonusMessage(quote){return quote.bonusGrosze?`Do tej kwoty doliczamy ${money(quote.bonusGrosze/100)} bonusu.`:`Do bonusu brakuje ${money((config.topup.bonusFromGrosze-quote.amountGrosze)/100)}.`;}
/** What a preset really puts on the wallet (regular bonus and the live promotion included); empty when it is just the price. */
function presetCredit(value){try{const q=topupView(window.RawCraftTopups.quote(value,config.topup));return q.totalCreditGrosze>q.amountGrosze?'→ '+money(q.totalCreditGrosze/100).replace(',00',''):'';}catch{return '';}}
function updateTopupUI(source){
  const field=document.querySelector('#topup-amount'), range=document.querySelector('#topup-range');if(!field||!range)return;
  let quote;
  try{quote=topupView(window.RawCraftTopups.quote(topupAmount,config.topup));}catch{}
  const valid=!!quote;
  field.setAttribute('aria-invalid',String(!valid));
  document.querySelector('#topup-error').textContent=valid?'':`Wpisz kwotę od ${money(config.topup.minGrosze/100)} do ${money(config.topup.maxGrosze/100)}, co ${money(config.topup.stepGrosze/100)}.`;
  document.querySelector('.topup-submit').disabled=!valid;
  for(const [key,value] of [['total',quote?.totalCreditGrosze],['paid',quote?.amountGrosze],['bonus',quote?.walletBonusGrosze]])document.querySelector('[data-topup-'+key+']').textContent=valid?(key==='bonus'?'+':'')+money(value/100):'—';
  const promo=quote?.promotion||null,total=document.querySelector('[data-topup-total]');
  total.classList.toggle('promo-gradient',!!promo);if(promo)total.setAttribute('style',promoStyle(promo));else total.removeAttribute('style');
  const presets=document.querySelector('.topup-presets');if(presets){if(promo)presets.setAttribute('style',promoStyle(promo));else presets.removeAttribute('style');}const chip=document.querySelector('[data-promo-chip]');if(chip)chip.innerHTML=promoChip(promo);
  const note=document.querySelector('[data-promo-note]');if(note){note.hidden=!promo;note.innerHTML=promo?promoNote(quote):'';if(promo)note.setAttribute('style',promoStyle(promo));}
  const example=document.querySelector('[data-promo-example]');if(example&&valid)example.textContent=money(quote.totalCreditGrosze/100);
  window.RawCraftCoins?.update(document.querySelector('[data-coin-pile]'),quote?.amountGrosze??null,config.topup.maxGrosze);
  if(!valid)return;
  if(source!==field)field.value=String(topupAmount/100);
  range.value=String(topupAmount/100);
  range.style.setProperty('--range-fill',(topupAmount-config.topup.minGrosze)/(config.topup.maxGrosze-config.topup.minGrosze)*100+'%');
  range.setAttribute('aria-valuetext',money(topupAmount/100));
  document.querySelectorAll('[data-topup-preset]').forEach(button=>{button.setAttribute('aria-pressed',String(Number(button.dataset.topupPreset)===topupAmount));const credit=button.querySelector('[data-preset-credit]');if(credit){credit.textContent=presetCredit(Number(button.dataset.topupPreset));button.classList.toggle('has-credit',!!credit.textContent);button.classList.toggle('is-promo',!!promo&&!!credit.textContent);}});
  const callout=document.querySelector('[data-bonus-callout]');
  callout.innerHTML=bonusCallout(quote);
  callout.classList.toggle('has-bonus',quote.bonusGrosze>0||!!promo);callout.classList.toggle('has-promotion',!!promo);
  if(promo)callout.setAttribute('style',promoStyle(promo));else callout.removeAttribute('style');
  saveStored('rawcraft-topup-amount',topupAmount);
}
function chooseTopup(value,source){topupAmount=value;updateTopupUI(source);}
function reviewTopup(){
  if(window.RawCraftAccount?.reviewCustomer&&!window.RawCraftAccount.reviewCustomer())return;
  let quote;try{quote=window.RawCraftShop.getQuote();}catch{toast('Wybierz prawidłową kwotę doładowania.');return;}
  const validation=consentError();if(validation){const feedback=document.querySelector('#topup-consent-error');if(feedback)feedback.innerHTML='<div class="form-notice form-notice-error"><span class="form-notice-icon" aria-hidden="true">'+icon('info')+'</span><span>'+esc(validation)+'</span></div>';document.querySelectorAll('[data-consent]').forEach(input=>input.setAttribute('aria-invalid',String(!shopConsents[input.dataset.consent])));document.querySelector('[data-consent="'+(!shopConsents.documents?'documents':'immediate')+'"]')?.focus();return;}
  const shown=topupView(quote),promo=shown.promotion;
  const promoHead=promo?`<div class="promo-review" style="${promoStyle(promo)}"><span class="promo-gradient promo-review-title">${esc(promo.label)}</span><span>${esc(promoWorth(promo))} · kończy się za <b data-promo-left>${promoLeft(promo)}</b></span></div>`:'';
  openModal(`${dialogHeader('wallet','Doładowanie portfela')}<p>Sprawdź kwotę przed przejściem do płatności.</p>${promoHead}<dl class="topup-breakdown topup-review"><div><dt>Twoja wpłata</dt><dd>${money(shown.amountGrosze/100)}</dd></div><div class="topup-bonus-line"><dt>Bonus do portfela${promoChip(promo)}</dt><dd>+${money(shown.walletBonusGrosze/100)}</dd></div><div class="topup-review-total"><dt>Na portfel trafi</dt><dd class="${promo?'promo-gradient':''}" ${promo?`style="${promoStyle(promo)}"`:''}>${money(shown.totalCreditGrosze/100)}</dd></div></dl>${promo?`<p class="topup-promo-note" style="${promoStyle(promo)}">${promoNote(shown)}</p>`:''}${window.RawCraftAccount?.checkoutMarkup()||'<p>Trwa ładowanie połączenia z kontem…</p>'}`);
}

const faqItems=config.faq;
function faq(){return `${pageHero('FAQ','Najczęstsze pytania','Wszystko, co warto wiedzieć przed pierwszym wejściem na serwer.')}<div class="container page-body"><div class="faq-layout"><div class="faq-search">${icon('search')}<input class="input" type="search" id="faq-search" placeholder="Wpisz pytanie, np. jak dołączyć…" aria-label="Wyszukaj pytanie"></div><div id="faq-results">${faqResults('')}</div><p class="shop-help">Nie ma tu Twojego pytania? <a href="/kontakt">Odezwij się do administracji.</a></p></div></div>`;}
function faqResults(query){const norm=t=>t.toLocaleLowerCase('pl').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l');const list=faqItems.filter(f=>norm(f.question+' '+f.answer).includes(norm(query.trim())));if(!list.length) return '<p class="no-results" role="status">Nie znaleziono pytań. Spróbuj innego hasła lub przejdź do kontaktu.</p>';return [...new Set(list.map(f=>f.group))].map(g=>`<section class="faq-group"><h2>${esc(g)}</h2>${list.filter(f=>f.group===g).map(f=>`<details class="faq-item" ${query?'open':''}><summary>${esc(f.question)}</summary><div>${esc(f.answer).replace(/\n/g,'<br>')}</div></details>`).join('')}</section>`).join('');}
function rulesParagraphs(section){if(section.attachment)return `<div class="rules-attachment">${section.paragraphs.map(p=>`<p>${esc(p)}</p>`).join('')}</div>`;let result='',listing='';for(const paragraph of section.paragraphs){const point=paragraph.match(/^(\d+)\.\s+([\s\S]*)$/),bullet=paragraph.match(/^•\s+([\s\S]*)$/),kind=point?'ol':bullet?'ul':'';if(kind!==listing){if(listing)result+='</'+listing+'>';if(kind)result+='<'+kind+'>';listing=kind;}result+=point?`<li value="${Number(point[1])}">${esc(point[2])}</li>`:bullet?`<li>${esc(bullet[1])}</li>`:`<p>${esc(paragraph)}</p>`;}return result+(listing?'</'+listing+'>':'');}
function rules(){const document=config.rulesDocument;return `${pageHero('Regulamin','Regulamin serwera','Zasady gry i korzystania z serwera RawCraft.')}<div class="container page-body rules-page"><div class="rules-document-heading"><div>${icon('scroll')}<span>Regulamin RAWCRAFT<small>Serwer, strona i doładowania</small></span></div><a class="button button-outline rules-download" href="dokumenty/regulamin-rawcraft-v1-6.pdf" download>Pobierz PDF ${icon('arrow')}</a></div><article class="rules-intro panel">${document.intro.map(paragraph=>`<p>${esc(paragraph)}</p>`).join('')}</article><div class="rules-sections">${document.sections.map(section=>`<details class="rules-section panel" id="${section.id}"><summary><span class="rules-number">${esc(section.label)}</span><h2>${esc(section.title)}</h2><span class="rules-toggle" aria-hidden="true">${icon('chevron')}</span></summary><div class="rules-section-body">${rulesParagraphs(section)}</div></details>`).join('')}</div></div>`;}
function privacy(){const document=config.privacyDocument||{intro:config.privacy,sections:[]};return `${pageHero('Polityka prywatności','Polityka prywatności','Informacje o danych osobowych na stronie RawCraft.')}<div class="container page-body rules-page privacy-page"><div class="rules-document-heading"><div>${icon('scroll')}<span>Polityka prywatności RAWCRAFT<small>Dane osobowe i pliki cookies</small></span></div><a class="button button-outline rules-download" href="dokumenty/polityka-prywatnosci-rawcraft-2027-01-01.pdf" download>Pobierz PDF ${icon('arrow')}</a></div><article class="rules-intro panel">${document.intro.length?document.intro.map(paragraph=>'<p>'+esc(paragraph)+'</p>').join(''):'<p class="document-pending">Dokument w przygotowaniu.</p>'}</article><div class="rules-sections">${document.sections.map(section=>`<details class="rules-section panel" id="${section.id}"><summary><span class="rules-number">${esc(section.label)}</span><h2>${esc(section.title)}</h2><span class="rules-toggle" aria-hidden="true">${icon('chevron')}</span></summary><div class="rules-section-body">${rulesParagraphs(section)}</div></details>`).join('')}</div></div>`;}
function planPage(){return `${pageHero('Plan wydarzeń','Plan <em>wydarzeń</em>','Najbliższe 7 dni na Survivalu z godzinami, a niżej opis każdego wydarzenia: co zrobić i co zdobędziesz.')}<div class="container page-body"><section class="plan-page panel" data-plan-page aria-live="polite"><p class="plan-empty">Pobieram plan z serwera…</p></section><section class="event-guides" data-event-guides></section></div>`;}
const parentModes=text=>text.replace('<span>/</span>','<span>/</span><a href="/tryby">Tryby</a><span>/</span>');
function modesPage(){return `${pageHero('Tryby','Wybierz swój <em>tryb</em>','Zobacz, co jest teraz otwarte, ilu graczy gra i kiedy rusza nowa edycja.')}<div class="container page-body">${window.RawCraftModesPage?.modesBody()||''}</div>`;}
function survivalPage(){return `${parentModes(pageHero('Survival','RawCraft <em>Survival</em>','Własna działka, ekipa, Otchłań i ekonomia, którą tworzą gracze.'))}<div class="container page-body">${window.RawCraftModesPage?.survivalBody()||''}</div>`;}
function rankingsPage(){return `${pageHero('Rankingi','Najlepsi <em>gracze</em>','Wybierz tryb i zobacz, kto prowadzi w tej edycji.')}<div class="container page-body">${window.RawCraftModesPage?.rankingsBody()||''}</div>`;}
function helpPage(){return `${pageHero('Pomoc techniczna','Pomoc <em>techniczna</em>','Najczęstsze problemy i proste kroki, które je rozwiązują.')}<div class="container page-body">${window.RawCraftModesPage?.helpBody()||''}</div>`;}
function duelsPage(){return `${parentModes(pageHero('Duels','RawCraft <em>Duels</em>','Pojedynki 1v1 i 2v2, SkyWars, wyścigi na elytrach, walki każdy na każdego i ranking każdej kategorii.'))}<div class="container page-body">${window.RawCraftDuelsPage?.body()||''}</div>`;}
function voicePage(){return `${pageHero('Czat głosowy','Rozmawiaj <em>głosem</em>','Pobierz darmowego moda i rozmawiaj z graczami, którzy stoją obok Ciebie. Instalacja zajmie około 5 minut.')}<div class="container page-body">${window.RawCraftVoicePage.body()}</div>`;}
function contact(){return `${pageHero('Kontakt','Kontakt','Pomoc w grze, sprawy sklepu i kontakt z administracją.')}<div class="container page-body">${notice('Wybierz poniżej sposób kontaktu z administracją serwera.')}<div class="contact-grid contact-grid--two"><section class="contact-box panel">${icon('discord')}<h2>Discord serwera</h2><p>Poznaj społeczność, porozmawiaj z ekipą i znajdź pomoc administracji w jednym miejscu.</p><button class="button button-primary" data-action="discord">Przejdź na Discorda ${icon('arrow')}</button></section><section class="contact-box panel">${icon('help')}<h2>Szybka odpowiedź</h2><p>Pytasz o dołączenie, wersję gry albo sklep? Sprawdź odpowiedzi na najczęstsze pytania.</p><a class="button button-outline" href="/faq">Sprawdź FAQ ${icon('arrow')}</a></section></div><div class="contact-bottom panel">${icon('shield')}<div><h2>Zgłaszasz problem w grze?</h2><p>Przygotuj nick, datę i opis sytuacji. Zrzut ekranu lub nagranie ułatwi administracji sprawdzenie zgłoszenia.</p></div></div></div>`;}
function news(){return pageHero('Aktualności','Aktualności','Ogłoszenia administracji, wydarzenia i zmiany na serwerze.')+window.RawCraftNewsView.render(config.news,new URLSearchParams(location.search).get('post'));}

function hydrateHomeContent(){
 const home=main.querySelector('.home-intro');if(!home)return;
 const settings=config.home;
 const lines=(value)=>RawCraftContent.lines(value).map(esc).join('<br> ');
 if(typeof settings.welcome==='string'&&home.querySelector('.welcome'))home.querySelector('.welcome').innerHTML='<span></span> '+esc(settings.welcome);
 if(Array.isArray(settings.modes))home.querySelector('.hero-modes').innerHTML=settings.modes.map(esc).join(' <b>•</b> ');
 if(settings.headline?.length&&home.querySelector('.nova-title'))home.querySelector('.nova-title').innerHTML=settings.headline.map(line=>{const word=settings.highlight||'',at=word?line.indexOf(word):-1;return '<span class="nova-title-line">'+(at<0?esc(line):esc(line.slice(0,at))+'<em>'+esc(word)+'</em>'+esc(line.slice(at+word.length)))+'</span>';}).join('');
 if(Array.isArray(settings.description))home.querySelector('.hero-copy > p').innerHTML=lines(settings.description);
 if(typeof settings.discordButton==='string')home.querySelector('.discord-button > span:not(.discord-button-icon)').textContent=settings.discordButton;
 if(Array.isArray(settings.benefits))home.querySelectorAll('.benefits > div').forEach((node,index)=>{const item=settings.benefits[index];if(!item)return;node.innerHTML='<span class="benefit-icon">'+icon(({bolt:'nova-pickaxe',shield:'nova-crest',diamond:'nova-cube',users:'nova-community'})[item.icon]||item.icon)+'</span><p><strong>'+esc(item.title||'')+'</strong><small>'+esc(item.description||'')+'</small></p>';});
 if(Array.isArray(settings.shopTitle))main.querySelector('.shop-banner h2').innerHTML=lines(settings.shopTitle);
 if(Array.isArray(settings.shopDescription))main.querySelector('.shop-banner-copy > p').innerHTML=lines(settings.shopDescription);
 const preview=main.querySelector('.news-preview');const latest=config.news[0];
 if(preview&&latest){preview.querySelector('h3').textContent=latest.title;preview.querySelector('p').textContent=latest.excerpt;preview.querySelector('.tag').textContent=latest.category;preview.querySelector('.news-date').textContent=RawCraftContent.dateLabel(latest.date);preview.querySelector('.news-date').hidden=!preview.querySelector('.news-date').textContent;preview.querySelector('.news-thumbnail').style.backgroundImage='url('+JSON.stringify(latest.image)+')';}
 else if(preview){preview.innerHTML='<p class="empty-news">Brak aktualności. Zajrzyj tu wkrótce.</p>';}
}

function renderRoute(){const pathname=location.pathname,search=location.search.slice(1);activeRoute=pathname.replace(/^\//,'')||'home';const views={sklep:shop,regulamin:rules,faq,kontakt:contact,aktualnosci:news,'polityka-prywatnosci':privacy,plan:planPage,voicechat:voicePage,duels:duelsPage,tryby:modesPage,survival:survivalPage,rankingi:rankingsPage,pomoc:helpPage};if(activeRoute==='home')main.replaceChildren(document.querySelector('#home-template').content.cloneNode(true));else if(views[activeRoute])main.innerHTML=views[activeRoute]();else{activeRoute='notfound';main.innerHTML=`${pageHero('404','Ten blok <em>jeszcze nie istnieje.</em>','Strona, której szukasz, nie została odnaleziona.')}<div class="container page-body"><a href="/" class="button button-primary">Wróć na stronę główną ${icon('arrow')}</a></div>`;}document.querySelectorAll('[data-route]').forEach(a=>{const selected=a.dataset.route===activeRoute||a.dataset.route==='tryby'&&['survival','duels'].includes(activeRoute);a.classList.toggle('active',selected);if(selected)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});const titles={home:'Twoja przygoda zaczyna się tutaj',sklep:'Sklep serwera',regulamin:'Regulamin',faq:'Najczęstsze pytania',kontakt:'Kontakt',aktualnosci:'Aktualności',plan:'Plan wydarzeń',duels:'RawCraft Duels',tryby:'Tryby',survival:'RawCraft Survival',rankingi:'Rankingi',pomoc:'Pomoc techniczna',voicechat:'Czat głosowy','polityka-prywatnosci':'Polityka prywatności',notfound:'Nie znaleziono strony'};document.title=`${config.serverName} — ${titles[activeRoute]}`;hydrateHomeContent();hydrateIcons(main);updateProfile();window.RawCraftStatus?.render();document.querySelector('#mobile-nav').hidden=true;document.querySelector('.menu-toggle').setAttribute('aria-expanded','false');if(modal.open)modal.close();const section=new URLSearchParams(search).get('sekcja');if(section&&activeRoute==='regulamin'){const target=document.getElementById(section);if(target?.matches('.rules-section'))target.open=true;target?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}else window.scrollTo({top:0,behavior:'instant'});}
let routeDrawn=false,routeTicket=0,routeAnimation=null,routePending=false;
const routePaths=new Set(['/','/sklep','/regulamin','/faq','/kontakt','/aktualnosci','/tryby','/survival','/rankingi','/pomoc','/plan','/duels','/voicechat','/polityka-prywatnosci']);
function navigate(destination,{replace=false,refresh=false}={}){
  const url=new URL(destination,location.origin);if(url.origin!==location.origin)return false;
  const target=url.pathname+url.search;
  if(modal.open)modal.close();document.querySelector('#mobile-nav').hidden=true;document.querySelector('.menu-toggle').setAttribute('aria-expanded','false');
  if(target===location.pathname+location.search&&!location.hash&&!refresh){window.scrollTo({top:0,behavior:'smooth'});return true;}
  if(target!==location.pathname+location.search||location.hash)history[replace?'replaceState':'pushState'](null,'',target);
  window.dispatchEvent(new CustomEvent('rawcraft:navigate'));return true;
}
window.RawCraftNavigation={navigate,get pending(){return routePending;}};
async function route(){
  const ticket=++routeTicket,animate=routeDrawn&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.hidden&&typeof main.animate==='function';
  const opacity=routeAnimation?getComputedStyle(main).opacity:1;routeAnimation?.cancel();routeAnimation=null;
  routePending=true;main.setAttribute('aria-busy','true');
  try{
    if(animate){main.inert=true;routeAnimation=main.animate([{opacity},{opacity:0}],{duration:140,easing:'ease-in',fill:'forwards'});await routeAnimation.finished.catch(()=>{});if(ticket!==routeTicket)return;}
    renderRoute();routeDrawn=true;main.inert=false;
    if(animate){
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));if(ticket!==routeTicket)return;
      routeAnimation?.cancel();routeAnimation=main.animate([{opacity:0},{opacity:1}],{duration:300,easing:'cubic-bezier(.2,.7,.2,1)'});
    }
    routePending=false;main.removeAttribute('aria-busy');window.dispatchEvent(new CustomEvent('rawcraft:route-ready'));
    if(routeAnimation){const current=routeAnimation;await current.finished.catch(()=>{});if(ticket===routeTicket){current.cancel();routeAnimation=null;}}
  }finally{if(ticket===routeTicket){routePending=false;main.inert=false;main.removeAttribute('aria-busy');}}
}
function openModal(body){modalContent.innerHTML=`<div class="dialog-content">${body}</div>`;if(!modal.open)modal.showModal();}
const dialogHeader=(symbol,title)=>`<div class="dialog-symbol">${icon(symbol)}</div><h2 id="modal-title">${title}</h2>`;
function join(){openModal(`${dialogHeader('play','Jak dołączyć do RawCraft')}<p>Wystarczą trzy kroki, żeby rozpocząć przygodę.</p><ol class="join-steps"><li>Uruchom Minecraft i wybierz tryb wieloosobowy.</li><li>Kliknij „Dodaj serwer” i wpisz poniższy adres.</li><li>Zapisz serwer na liście i dołącz do gry.</li></ol><div class="address-display"><strong>${esc(config.connectionAddress)}</strong><button class="icon-button" data-action="copy" aria-label="Skopiuj adres serwera">${icon('copy')}</button></div>${!config.addressConfirmed?'<div class="address-note">Adres z projektu — wymaga potwierdzenia przez administrację.</div>':''}${config.minecraftVersion?'<p class="field-help">Wersja Minecraft: '+esc(config.minecraftVersion)+'.</p>':''}<button class="button button-primary join-copy" data-action="copy">${icon('copy')}Skopiuj adres serwera</button>`);}
function profile(){window.RawCraftAccount?.open();}
async function copyAddress(button){
  const control=button?.matches?.('[data-copy-address]')?button:null;
  const reset=()=>{control?.classList.remove('is-copied');control?.setAttribute('aria-label','Skopiuj adres serwera');};
  if(control){clearTimeout(control.copyTimer);reset();}
  try{
    if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(config.connectionAddress);
    else{const area=document.createElement('textarea');area.value=config.connectionAddress;area.style.position='fixed';area.style.opacity='0';(modal.open?modalContent:document.body).append(area);area.select();const copied=document.execCommand('copy');area.remove();if(!copied)throw new Error('Clipboard blocked');}
    if(control?.isConnected){control.classList.add('is-copied');control.setAttribute('aria-label','Adres serwera skopiowany');control.copyTimer=setTimeout(reset,2400);}
    toast('Skopiowano adres: '+config.connectionAddress);
  }catch{reset();toast('Nie udało się skopiować. Adres: '+config.connectionAddress);}
}

/* Zawsze aktualne zaproszenie: serwer strony przekierowuje na link z bota, ten sam co /discord w grze. */
function discord(){window.open('/discord','_blank','noopener,noreferrer');}
function wallet(){window.RawCraftAccount?.wallet();}
document.addEventListener('click',event=>{const preset=event.target.closest('[data-topup-preset]');if(preset){chooseTopup(Number(preset.dataset.topupPreset));return;}const action=event.target.closest('[data-action]')?.dataset.action;if(!action)return;const actions={join,profile,copy:copyAddress,discord,wallet,topup:reviewTopup};actions[action]?.(event.target.closest('[data-action]'));});
document.addEventListener('change',event=>{const key=event.target.dataset?.consent;if(!['documents','immediate'].includes(key))return;shopConsents[key]=event.target.checked===true;syncConsents();});
document.addEventListener('input',event=>{if(event.target.id==='topup-range'||event.target.id==='topup-amount'){const value=event.target.value===''?NaN:Number(event.target.value)*100;chooseTopup(value,event.target);return;}if(event.target.id==='faq-search')document.querySelector('#faq-results').innerHTML=faqResults(event.target.value);});
document.querySelector('.dialog-close').addEventListener('click',()=>modal.close());
document.addEventListener('click',event=>{
  const anchor=event.target.closest('a[href]');if(!anchor||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||anchor.hasAttribute('download')||anchor.target&&anchor.target!=='_self')return;
  if(anchor.classList.contains('skip-link')){event.preventDefault();main.focus({preventScroll:true});main.scrollIntoView({behavior:'instant'});return;}
  const href=anchor.getAttribute('href'),url=new URL(href.startsWith('#/')?href.slice(1):anchor.href,location.origin);
  if(url.origin!==location.origin||!routePaths.has(url.pathname)||url.hash)return;
  event.preventDefault();navigate(url.pathname+url.search);
});
modal.addEventListener('click',event=>{if(event.target===modal){const box=modal.getBoundingClientRect();if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)modal.close();}});
document.querySelector('.menu-toggle').addEventListener('click',event=>{const menu=document.querySelector('#mobile-nav');menu.hidden=!menu.hidden;event.currentTarget.setAttribute('aria-expanded',String(!menu.hidden));});
document.querySelector('#year').textContent=new Date().getFullYear();
window.addEventListener('rawcraft:navigate',route);
window.addEventListener('popstate',()=>{if(location.hash.startsWith('#/'))navigate(location.hash.slice(1),{replace:true});else window.dispatchEvent(new CustomEvent('rawcraft:navigate'));});
window.addEventListener('hashchange',()=>{if(location.hash.startsWith('#/'))navigate(location.hash.slice(1),{replace:true});});
hydrateIcons();route();

