(() => {
  'use strict';
  const main = document.querySelector('#main');
  const header = document.querySelector('.header');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const smallScreen = window.matchMedia('(max-width: 760px)');
  let scriptsReady=document.readyState===undefined||document.readyState==='complete';
  const scriptWaiters=new Set();
  if(!scriptsReady)document.addEventListener('DOMContentLoaded',()=>{scriptsReady=true;for(const callback of scriptWaiters)callback();scriptWaiters.clear();},{once:true});
  const afterScripts=callback=>{if(scriptsReady)callback();else scriptWaiters.add(callback);};
  let revealObserver;
  let heroObserver;
  let benefitsObserver;
  // Stan dokumentu: powrót przez routing nie odtwarza powitania ikon.
  const initialRoute=location.pathname.replace(/^\//,'');
  let benefitsCanAnimate=initialRoute===''||initialRoute==='home';
  let routeGeneration = 0;
  let sceneTimer;
  let refreshFrame = 0;
  let scrollFrame = 0;
  let counterFrame = 0;
  let counterNode = null;
  const rulesMotions = new Map();

  function finishRulesMotion(details, motion) {
    if(rulesMotions.get(details)!==motion)return;
    details.open=motion.opening;
    details.style.overflow=motion.overflow;
    details.classList.remove('is-expanding','is-collapsing');
    motion.height.cancel();
    motion.content.cancel();
    rulesMotions.delete(details);
  }

  function stopRulesMotions() {
    for(const [details,motion] of rulesMotions)finishRulesMotion(details,motion);
  }

  document.addEventListener('click',event=>{
    const summary=event.target.closest?.('.rules-section > summary, .faq-item > summary');
    if(!summary || event.button>0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)return;
    const details=summary.parentElement;
    const content=details.querySelector('.rules-section-body, :scope > div');
    if(!content || typeof details.animate!=='function' || reducedMotion.matches)return;
    event.preventDefault();
    const previous=rulesMotions.get(details);
    const opening=previous?!previous.opening:!details.open;
    // Zachowaj bieżącą wysokość także przy odwróceniu animacji w połowie.
    const from=details.getBoundingClientRect().height;
    const opacity=previous?Number(window.getComputedStyle(content).opacity):(opening?0:1);
    const overflow=previous?.overflow??details.style.overflow;
    if(previous){previous.height.onfinish=null;previous.height.cancel();previous.content.cancel();}
    details.open=true;
    details.style.overflow='hidden';
    details.classList.toggle('is-expanding',opening);
    details.classList.toggle('is-collapsing',!opening);
    const border=details.offsetHeight-details.clientHeight;
    const to=opening?details.getBoundingClientRect().height:summary.getBoundingClientRect().height+border;
    const duration=opening?480:360;
    const height=details.animate([{height:`${from}px`},{height:`${to}px`}],{duration,easing:'cubic-bezier(.22,1,.36,1)'});
    const text=content.animate([{opacity},{opacity:opening?1:0}],{duration:opening?380:220,easing:'ease-out',fill:'both'});
    const motion={opening,overflow,height,content:text};
    rulesMotions.set(details,motion);
    height.onfinish=()=>finishRulesMotion(details,motion);
  });

  function stopPlayerCount() {
    if (counterFrame) cancelAnimationFrame(counterFrame);
    counterFrame = 0;
    if (counterNode?.isConnected) counterNode.textContent = counterNode.dataset.playerCount || '—';
    counterNode = null;
  }

  function animatePlayerCount(node, generation, options = {}) {
    stopPlayerCount();
    if (!node || node.dataset.playerCount === '') return;
    const target = Number(node.dataset.playerCount);
    if (!Number.isFinite(target) || target < 0) return;
    const from = Number.isFinite(options.from) ? Math.max(0, options.from) : 0;
    if (reducedMotion.matches || smallScreen.matches || document.hidden || from === target) { node.textContent = String(target); node.dataset.countAnimated = 'true'; return; }
    counterNode = node;
    node.textContent = String(from);
    const start = performance.now() + (options.delay ?? 550);
    const tick = now => {
      if (generation !== routeGeneration || !node.isConnected) { stopPlayerCount(); return; }
      const progress = Math.max(0, Math.min(1, (now - start) / 1350));
      node.textContent = String(Math.round(from + (target - from) * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) counterFrame = requestAnimationFrame(tick);
      else { node.dataset.countAnimated = 'true'; counterFrame = 0; counterNode = null; }
    };
    counterFrame = requestAnimationFrame(tick);
  }

  window.addEventListener('rawcraft:player-count', event => {
    const node = event.detail?.node;
    if (!node) return;
    if (event.detail.players === null) { stopPlayerCount(); node.textContent = '—'; return; }
    if (!node.closest('.hero')?.classList.contains('scene-ready')) return;
    const played = node.dataset.countAnimated === 'true';
    animatePlayerCount(node, routeGeneration, { from: played ? Number(event.detail.previousCount) || 0 : 0, delay: played ? 0 : 100 });
  });

  function revealContent(elements) {
    if (reducedMotion.matches || !('IntersectionObserver' in window)) return;
    revealObserver ??= new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        afterScripts(()=>requestAnimationFrame(()=>{if(entry.target.isConnected)entry.target.classList.add('is-visible');}));
        revealObserver.unobserve(entry.target);
      }
    }, { threshold: 0.08, rootMargin: '0px 0px -16px 0px' });
    elements.forEach((element, index) => {
      if(element.matches('.home-intro .benefits')){
        element.style.setProperty('--reveal-delay','0ms');
        element.classList.add('reveal-waiting');
        return; // Sekcja zalet czeka na osadzenie panelu i swoją widoczność.
      }
      // A card's translate effect is independent of its existing hover transform.
      element.style.setProperty('--reveal-delay', `${(index % 3) * 95}ms`);
      element.classList.add('reveal-waiting');
      revealObserver.observe(element);
    });
  }

  function addParticles(hero) {
    const layer = hero.querySelector('.hero-particles');
    if (!layer || reducedMotion.matches) { layer?.replaceChildren(); return; }
    const fragment = document.createDocumentFragment();
    // Deterministic positions keep reloads and viewport changes visually stable.
    for (let index = 0; index < 48; index++) {
      const particle = document.createElement('span');
      particle.style.cssText = `--x:${3 + (index * 37) % 94}%;--y:${14 + (index * 23) % 84}%;--drift:${-34 + (index * 11) % 69}px;--rise:${80 + (index * 23) % 130}px;--life:${8.5 + (index * 5) % 7}s;--delay:-${(index * 2.7).toFixed(1)}s;--size:${index % 5 === 0 ? 4 : index % 3 === 0 ? 3 : 2}px;--peak:${index % 3 === 0 ? '.95' : '.75'}`;
      fragment.append(particle);
    }
    layer.replaceChildren(fragment);
  }

  function enterPageArt(generation) {
    const image=main.querySelector('.page-hero-art img');
    if(!image)return;
    const art=image.parentElement;
    art.classList.add('art-preparing');
    const show=()=>{
      if(generation!==routeGeneration || !image.isConnected)return;
      // Dwie klatki pozwalają przygotować warstwę przed zmianą przezroczystości.
      afterScripts(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
        if(generation===routeGeneration && image.isConnected)art.classList.add('art-ready');
      })));
    };
    if(typeof image.decode==='function')image.decode().then(show,show);
    else if(image.complete)show();
    else {image.addEventListener('load',show,{once:true});image.addEventListener('error',show,{once:true});}
    art.addEventListener('animationend',event=>{
      if(event.target!==art || event.animationName!=='page-art-arrive')return;
      art.classList.remove('art-preparing','art-ready');
    });
  }

  function prepareBenefitMotions(benefits){
    for(const element of benefits.querySelectorAll('.benefit-icon')){
      if(element.dataset.benefitMotion)continue;
      const symbol=element.querySelector('[data-symbol]')?.dataset.symbol;
      const kind={'nova-pickaxe':'pickaxe','nova-crest':'shield','nova-community':'community','nova-cube':'cube'}[symbol];
      if(!kind)continue;element.dataset.benefitMotion=kind;
      if(kind==='pickaxe'){
        const sparks=document.createElement('span');sparks.className='benefit-impact';sparks.setAttribute('aria-hidden','true');
        sparks.innerHTML='<i></i><i></i><i></i>';element.append(sparks);
      }else if(kind==='shield'){
        const wave='<svg class="benefit-shield-wave" viewBox="0 0 128 128" aria-hidden="true"><path d="m64 8 43 17-5 43-19 26-19 17-19-17-19-26-5-43z"/></svg>';
        element.insertAdjacentHTML('beforeend',wave+wave);
      }else if(kind==='cube'){
        const stage=document.createElement('span');stage.className='benefit-cube-stage';stage.setAttribute('aria-hidden','true');
        stage.innerHTML='<span class="benefit-cube"><i></i><i></i><i></i><i></i><i></i><i></i></span>';element.append(stage);
      }
    }
  }

  function enterScene(hero, generation) {
    heroObserver?.disconnect();
    clearTimeout(sceneTimer);
    document.body.classList.remove('scene-loading');
    if (!hero) return;
    const animateBenefitGreeting=benefitsCanAnimate;
    benefitsCanAnimate=false;
    if (reducedMotion.matches) {
      const panel=hero.querySelector('.activity-panel');
      if(panel)panel.dataset.panelEntered='true';
      return;
    }
    addParticles(hero);
    const playerCount = hero.querySelector('[data-player-count]');
    if (playerCount && playerCount.dataset.playerCount !== '') playerCount.textContent = '0';
    const sequence = hero.querySelectorAll('.hero-copy > *');
    sequence.forEach((element, index) => {
      element.style.setProperty('--entrance-delay', `${[80,180,300,420][index]??(420+(index-3)*120)}ms`);
      element.classList.add('hero-sequence');
    });
    const panel=hero.querySelector('.activity-panel');
    const benefits=hero.closest('.home-intro')?.querySelector('.benefits');
    let panelSettled=!panel,benefitsVisible=false;
    const greetBenefits=()=>{
      if((panelSettled||!animateBenefitGreeting)&&benefitsVisible&&generation===routeGeneration&&benefits?.isConnected&&!reducedMotion.matches){
        benefits.classList.add('is-visible');
        if(animateBenefitGreeting)benefits.classList.add('benefits-greeting');
      }
    };
    if(panel){
      delete panel.dataset.panelEntered;
      panel.querySelector('.activity-entry-glow')?.remove();
      const rim=document.createElement('span');
      rim.className='activity-entry-glow';rim.setAttribute('aria-hidden','true');
      panel.append(rim);
      rim.addEventListener('animationend',event=>{
        if(event.target===rim&&event.animationName==='nova-frame-greeting')rim.remove();
      });
      panel.classList.add('hero-panel-entry','panel-prepared');
      const finishPanel=event=>{
        if(event.target!==panel||event.animationName!=='nova-panel-enter')return;
        panel.removeEventListener('animationend',finishPanel);panel.removeEventListener('animationcancel',finishPanel);
        if(event.type==='animationend'){
          // Rozdziel zakończenie wejścia i obsługę najazdu na osobne klatki.
          // W przeciwnym razie :hover potrafi przestawić kartę bez przejścia.
          panel.style.transform=getComputedStyle(panel).transform;
          panel.classList.remove('hero-panel-entry');
          requestAnimationFrame(()=>{
            if(generation!==routeGeneration||!panel.isConnected||reducedMotion.matches)return;
            panel.dataset.panelEntered='true';
            requestAnimationFrame(()=>{
              if(generation!==routeGeneration||!panel.isConnected||reducedMotion.matches)return;
              panel.style.removeProperty('transform');panel.classList.remove('panel-prepared');
              rim.classList.add('is-playing');panelSettled=true;greetBenefits();
            });
          });
        }else {panel.classList.remove('panel-prepared');rim.remove();}
      };
      panel.addEventListener('animationend',finishPanel);panel.addEventListener('animationcancel',finishPanel);
    }
    hero.classList.add('scene-preparing');
    hero.classList.add('scene-entering');
    hero.querySelector('.hero-art')?.addEventListener('animationend',event=>{
      if(event.animationName==='panorama-enter')hero.classList.remove('scene-entering');
    });
    hero.querySelector('.hero-art')?.addEventListener('animationcancel',()=>hero.classList.remove('scene-entering'),{once:true});
    document.body.classList.add('scene-loading');
    let settled = false;
    const finish = () => {
      if (settled || generation !== routeGeneration || !hero.isConnected) return;
      settled = true;
      clearTimeout(sceneTimer);
      hero.classList.remove('scene-preparing');
      hero.classList.add('scene-ready');
      hero.dispatchEvent(new CustomEvent('rawcraft:scene-ready',{bubbles:true}));
      if(benefits){
        prepareBenefitMotions(benefits);
        const greet=()=>{benefitsVisible=true;greetBenefits();};
        if('IntersectionObserver' in window){
          const observer=new IntersectionObserver(entries=>{
            if(entries.some(entry=>entry.isIntersecting)){greet();observer.disconnect();}
          },{threshold:.18});
          benefitsObserver=observer;observer.observe(benefits);
        }else greet();
      }
      document.body.classList.remove('scene-loading');
      animatePlayerCount(playerCount, generation);
    };
    const titleImage=hero.querySelector('.hero-title img');
    let sceneDecoded=false,titleDecoded=!titleImage||typeof titleImage.decode!=='function';
    let revealQueued=false;
    const reveal=()=>{
      if(!sceneDecoded||!titleDecoded||revealQueued)return;revealQueued=true;
      afterScripts(()=>requestAnimationFrame(()=>requestAnimationFrame(finish)));
    };
    if(!titleDecoded)titleImage.decode().catch(()=>{}).then(()=>{titleDecoded=true;reveal();});
    const scene = new Image();
    let decoding=false;
    const prepareScene=()=>{
      if(decoding)return;decoding=true;
      const ready=()=>{sceneDecoded=true;reveal();};
      if(typeof scene.decode==='function')scene.decode().then(ready,ready);else ready();
    };
    scene.onload = scene.onerror = prepareScene;
    scene.src = 'assets/hero-minecraft-v2.webp';
    // Ensure a slow or failed asset can never leave the page waiting indefinitely.
    sceneTimer = window.setTimeout(()=>afterScripts(finish), 1800);
    if (scene.complete) prepareScene();
    if ('IntersectionObserver' in window) {
      heroObserver = new IntersectionObserver(entries => {
        hero.classList.toggle('motion-paused', !entries[0].isIntersecting);
      }, { threshold: 0 });
      heroObserver.observe(hero);
    }
  }

  function refresh() {
    stopRulesMotions();
    stopPlayerCount();
    refreshFrame = 0;
    const generation = ++routeGeneration;
    revealObserver?.disconnect();
    revealObserver = null;
    heroObserver?.disconnect();
    benefitsObserver?.disconnect();
    main.querySelectorAll('.benefits-greeting').forEach(element=>element.classList.remove('benefits-greeting'));
    clearTimeout(sceneTimer);
    document.body.classList.remove('scene-loading');
    main.querySelectorAll('.reveal-waiting').forEach(element => element.classList.remove('reveal-waiting', 'is-visible'));
    const targets = main.querySelectorAll('.benefits, .main-grid > *, .lower-grid > *, .community-banner, .page-hero .breadcrumbs, .page-hero h1, .page-hero p, .topup-selector, .topup-summary, .topup-explainer, .page-body > .notice, .faq-search, .faq-group, .contact-box, .contact-bottom, .side-menu, .prose, .rules-document-heading, .rules-intro, .rules-section, .article-card');
    try {
      revealContent([...targets]);
      enterPageArt(generation);
      enterScene(main.querySelector('.hero'), generation);
    } catch {
      // Enhancement failure must never hide content or block existing controls.
      main.querySelectorAll('.reveal-waiting').forEach(element => element.classList.remove('reveal-waiting'));
      main.querySelector('.hero')?.classList.remove('scene-preparing','scene-entering');
      main.querySelector('.page-hero-art')?.classList.remove('art-preparing','art-ready');
      document.body.classList.remove('scene-loading');
    }
  }

  function scheduleRefresh(records) {
    if (refreshFrame || !records.some(record => record.target === main || record.target.id === 'product-grid')) return;
    const routeChanged = records.some(record => record.target === main);
    refreshFrame = requestAnimationFrame(() => {
      refreshFrame = 0;
      if (routeChanged) refresh();
      else revealContent([...main.querySelectorAll('#product-grid .product-card')]);
    });
  }
  new MutationObserver(scheduleRefresh).observe(main, { childList: true, subtree: true });

  function updateHeaderState() {
    scrollFrame = 0;
    const top = Math.max(0, window.scrollY);
    if (header) header.classList.toggle('is-scrolled', top > (header.classList.contains('is-scrolled') ? 24 : 72));
  }
  window.addEventListener('scroll', () => {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(updateHeaderState);
  }, { passive: true });
  reducedMotion.addEventListener('change', () => {
    stopRulesMotions();
    main.querySelectorAll('.activity-entry-glow').forEach(element=>element.remove());
    main.querySelectorAll('.activity-panel').forEach(element=>{element.style.removeProperty('transform');element.classList.remove('panel-prepared');});
    main.querySelectorAll('.hero-sequence, .hero-panel-entry').forEach(element => element.classList.remove('hero-sequence', 'hero-panel-entry'));
    main.querySelectorAll('.hero').forEach(element => element.classList.remove('scene-ready', 'scene-preparing','scene-entering'));
    main.querySelectorAll('.hero-particles').forEach(element => element.replaceChildren());
    refresh();
    updateHeaderState();
  });
  smallScreen.addEventListener('change', updateHeaderState);
  const menu=document.querySelector('#mobile-nav'),menuToggle=document.querySelector('.menu-toggle');
  const closeNavigation=()=>{if(!menu||!menuToggle)return;menu.hidden=true;menuToggle.setAttribute('aria-expanded','false');};
  document.addEventListener('click',event=>{
    if(!event.target.closest('.header')||event.target.closest('[data-account="toggle"]'))closeNavigation();
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&menu&&!menu.hidden){closeNavigation();menuToggle.focus({preventScroll:true});}
  });
  matchMedia('(min-width:1280px)').addEventListener('change',event=>{if(event.matches)closeNavigation();});
  document.addEventListener('visibilitychange', () => {
    document.body.classList.toggle('tab-inactive', document.hidden);
    if (document.hidden) stopPlayerCount();
  });
  if(window.RawCraftBoot)window.RawCraftBoot.ready.then(()=>{refresh();updateHeaderState();});
  else {refresh();updateHeaderState();}
})();
