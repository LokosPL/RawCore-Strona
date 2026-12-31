import { randomBytes, randomUUID, createHash } from 'node:crypto';
import { isIP } from 'node:net';
import { transaction } from './store.mjs';
import { createPayment, equalSecret, verifyPayment } from './paybylink.mjs';
import { createCoreAuth } from './core-auth.mjs';
import { createCorePayments } from './core-payments.mjs';
import { SESSION_SECONDS, SESSION_MS } from './session-policy.mjs';
import { readOrderHistory } from './order-history.mjs';
import {recentPurchases,publicSkinAllowed} from './recent-purchases.mjs';
import {skinPng} from './skins.mjs';
import {emptyEventFeed} from './server-events.mjs';
import {createRankingFeed} from './rankings.mjs';
import {createAdminApi} from './admin-api.mjs';
import {createAdminPageGuard} from './admin-page.mjs';
import {createNewsCommunity} from './news-community.mjs';
import {createGuestCheckout} from './guest-checkout.mjs';
import {createAccountNotifications} from './account-notifications.mjs';
import '../dist/doladowania.js';

const hash = value => createHash('sha256').update(value).digest('hex');
const random = () => randomBytes(32).toString('base64url');
const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
const nicknamePattern = /^[A-Za-z0-9_]{3,16}$/;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const integer = (value, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(value) && value >= 0 && value <= max;

export function createApi({ db, catalog, topupSettings = { enabled: false }, legalSettings = null, env = process.env, fetcher = fetch, now = Date.now, bridge = null, content = null, assets = [] }) {
  if (topupSettings.enabled) globalThis.RawCraftTopups.validate(topupSettings);
  const originUrl = new URL(env.PUBLIC_ORIGIN || 'http://localhost:3214');
  const origin = originUrl.origin;
  const secure = originUrl.protocol === 'https:';
  const loopback = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  const httpTest = !secure && !loopback && originUrl.protocol === 'http:' && env.ALLOW_HTTP_TEST === 'true' && isIP(originUrl.hostname.replace(/^\[|\]$/g, '')) !== 0;
  if (!secure && !loopback && !httpTest) throw new Error('PUBLIC_ORIGIN wymaga HTTPS. Test pod IP wymaga ALLOW_HTTP_TEST=true.');
  const coreSecret = env.CORE_API_SECRET || '';
  const coreMode=env.CORE_LOGIN_MODE||'legacy';
  if(!['core-v1','legacy'].includes(coreMode))throw Error('CORE_LOGIN_MODE: dozwolone core-v1 albo legacy.');
  const coreV1 = coreMode === 'core-v1';
  const coreEnabled = coreSecret.length >= 32 && !httpTest && !coreV1;
  const payment = { origin, shopId: Number(env.PAYBYLINK_SHOP_ID), secret: env.PAYBYLINK_SECRET || '' };
  const paymentKeysConfigured = integer(payment.shopId) && payment.shopId > 0 && payment.secret.length >= 16 && secure;
  const paymentsConfigured = env.PAYMENTS_ENABLED === 'true' && coreEnabled && paymentKeysConfigured;
  const documentsReady = !topupSettings.enabled || legalSettings?.ready === true && typeof legalSettings.version === 'string' && legalSettings.version.trim().length > 0 && legalSettings.version.length <= 100 && typeof legalSettings.termsText === 'string' && !!legalSettings.termsText.trim() && typeof legalSettings.privacyText === 'string' && !!legalSettings.privacyText.trim();
  const rates = new Map();
  function rate(key, limit, ms) {
    if (rates.size > 10000) { for (const [id, value] of rates) if (value.until <= now()) rates.delete(id); if (rates.size > 10000) fail(429, 'Spróbuj ponownie za chwilę.'); }
    const value = rates.get(key);
    if (!value || value.until <= now()) { rates.set(key, { count: 1, until: now() + ms }); return; }
    if (++value.count > limit) fail(429, 'Zbyt wiele prób. Spróbuj ponownie za chwilę.');
  }
  function send(res, status, body) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    res.end(JSON.stringify(body));
  }
  function cookie(res, name, value, seconds) {
    const previous = res.getHeader('Set-Cookie') || [];
    const values=[`${name}=${value}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${seconds}${secure ? '; Secure' : ''}`];
    if(name==='rawcraft_session')values.push(`rawcraft_browser_session=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${seconds}${secure?'; Secure':''}`);
    res.setHeader('Set-Cookie', [...previous,...values]);
  }
  function readCookie(req, name) {
    const parts=(req.headers.cookie||'').split(';').map(v=>v.trim());
    const root=name==='rawcraft_session'?parts.find(v=>v.startsWith('rawcraft_browser_session='))?.slice('rawcraft_browser_session='.length):null;
    const value = root || parts.find(v => v.startsWith(name + '='))?.slice(name.length + 1) || '';
    return /^[A-Za-z0-9_-]{43}$/.test(value) ? value : '';
  }
  function migrateSession(req,res,s){
    if((req.headers.cookie||'').split(';').some(v=>v.trim().startsWith('rawcraft_browser_session=')))return;
    const token=readCookie(req,'rawcraft_session'),seconds=Math.ceil((s.expires_at-now())/1000);
    if(!token||seconds<=0)return;
    const previous=res.getHeader('Set-Cookie')||[];
    res.setHeader('Set-Cookie',[...previous,`rawcraft_browser_session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${seconds}${secure?'; Secure':''}`]);
  }
  function clientIp(req){
    const remote=req.socket.remoteAddress||'',localProxy=['127.0.0.1','::1','::ffff:127.0.0.1'].includes(remote),realIp=req.headers['x-real-ip'];
    return env.TRUST_PROXY_LOOPBACK==='true'&&localProxy&&typeof realIp==='string'&&isIP(realIp)?realIp:remote||'unknown';
  }
  async function body(req) {
    if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) fail(415, 'Wymagany format JSON.');
    const chunks = []; let size = 0;
    for await (const chunk of req) { size += chunk.length; if (size > 16384) fail(413, 'Żądanie jest za duże.'); chunks.push(chunk); }
    try { const data = JSON.parse(Buffer.concat(chunks).toString('utf8')); if (!data || Array.isArray(data) || typeof data !== 'object') throw Error(); return data; }
    catch { fail(400, 'Niepoprawne dane.'); }
  }
  function checkOrigin(req) { if (req.headers.origin !== origin) fail(403, 'Odśwież stronę i spróbuj ponownie.'); }
  function session(req, csrf = false) {
    const token = readCookie(req, 'rawcraft_session');
    const value = token && db.prepare('SELECT * FROM sessions WHERE token_hash=? AND expires_at>?').get(hash(token), now());
    if (!value) fail(401, 'Zaloguj się przez Minecrafta.');
    if (csrf && !equalSecret(req.headers['x-csrf-token'], value.csrf)) fail(403, 'Odśwież stronę i spróbuj ponownie.');
    return value;
  }
  function core(req) {
    if (!coreEnabled || !equalSecret(req.headers.authorization, 'Bearer ' + coreSecret)) fail(403, 'Brak dostępu.');
    db.prepare("INSERT INTO service_state(key,value) VALUES('core_seen',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(now());
  }
  function ready() {
    const seen = db.prepare("SELECT value FROM service_state WHERE key='core_seen'").get()?.value || 0;
    return paymentsConfigured && documentsReady && now() - seen < 120000;
  }
  function publicProfile(uuid) {
    const p = db.prepare('SELECT * FROM players WHERE uuid=?').get(uuid);
    return { uuid: p.uuid, nickname: p.nickname, rank: p.rank, balanceGrosze: p.balance, playSeconds: p.play_seconds, kills: p.kills, updatedAt: p.updated_at };
  }
  function savePlayer(p) {
    if (!uuidPattern.test(p.uuid || '') || !nicknamePattern.test(p.nickname || '') || typeof p.rank !== 'string' || !p.rank.trim() || p.rank.length > 64 ||
        !integer(p.balanceGrosze, 1000000000) || !integer(p.playSeconds ?? 0) || !integer(p.kills ?? 0)) fail(400, 'Niepoprawny profil gracza.');
    const value = { ...p, uuid: p.uuid.toLowerCase() };
    db.prepare(`INSERT INTO players VALUES(?,?,?,?,?,?,?) ON CONFLICT(uuid) DO UPDATE SET
      nickname=excluded.nickname,rank=excluded.rank,balance=excluded.balance,play_seconds=excluded.play_seconds,kills=excluded.kills,updated_at=excluded.updated_at`)
      .run(value.uuid, p.nickname, p.rank.trim(), p.balanceGrosze, p.playSeconds ?? 0, p.kills ?? 0, now());
    return value.uuid;
  }
  function orderSummary(order) { return { id: order.id, status: order.status, amountGrosze: order.amount, paymentUrl: order.payment_url, items: JSON.parse(order.items) }; }
  const coreAuth=coreV1?createCoreAuth({db,env,fetcher,now,httpTest,body,cookie,readCookie,send,rate,bridge,migrateSession}):null;
  const corePayments=coreV1?createCorePayments({db,auth:coreAuth,bridge,env,payment,keysConfigured:paymentKeysConfigured,topupSettings,legalSettings,fetcher,now,body,send,rate}):null;
  const guestCheckout=corePayments?createGuestCheckout({db,auth:coreAuth,payments:corePayments,bridge,body,cookie,readCookie,send,rate,now}):null;
  const newsCommunity=content&&coreAuth?createNewsCommunity({db,auth:coreAuth,content,body,send,rate,now}):null;
  const notifications=content&&coreAuth?createAccountNotifications({db,auth:coreAuth,content,body,send,rate,now,events:()=>bridge?.events?.()}):null;
  const admin=content?createAdminApi({db,auth:coreAuth,content,env,bridge,paymentReady:()=>env.PAYMENTS_ENABLED==='true'&&['live','test'].includes(env.PAYBYLINK_MODE)&&paymentKeysConfigured&&documentsReady&&topupSettings.enabled&&!!bridge?.supportsTopup(env.PAYBYLINK_MODE==='test'),paymentChecks:()=>[['Włączenie doładowań',env.PAYMENTS_ENABLED==='true'],['Tryb operatora',['live','test'].includes(env.PAYBYLINK_MODE)],['Konfiguracja PayByLink i HTTPS',paymentKeysConfigured],['Dokumenty i zgody',documentsReady],['Oferta doładowań',!!topupSettings.enabled],['Połączenie z Minecraftem',!!bridge?.available],['Obsługa portfela w Core',!!bridge?.walletTopups],['Zgodność trybu płatności z Core',!!bridge?.supportsTopup(env.PAYBYLINK_MODE==='test')],['Potwierdzanie tożsamości Discord',!!bridge?.ownerIdentity],['Potwierdzenia zakupu na e-mail (SMTP)',corePayments?.mailState().status==='ready']].map(([name,ok])=>({name,ok})),mailState:()=>corePayments?.mailState(),send,rate,now,assets,newsCommunity}):null;

  const handle=async function(req, res) {
    const url = new URL(req.url, origin), path = url.pathname;
    if (!path.startsWith('/api/')) return false;
    try {
      if (httpTest && path !== '/api/shop') fail(path === '/api/me' ? 401 : 503, 'Logowanie i płatności będą dostępne po podłączeniu HTTPS.');
      const method = req.method;
      const ip=clientIp(req);
      if (!path.startsWith('/api/core/') && path !== '/api/payments/paybylink/notify') rate(ip + ':all', 240, 60000);
      if (['POST', 'DELETE'].includes(method) && !path.startsWith('/api/core/') && path !== '/api/payments/paybylink/notify') checkOrigin(req);
      if(admin&&await admin.handle(req,res,path,method,ip))return true;
      if(newsCommunity&&await newsCommunity.handle(req,res,path,method,ip))return true;
      if(notifications&&await notifications.handle(req,res,path,method))return true;
      if(guestCheckout&&await guestCheckout.handle(req,res,path,method,ip))return true;
      if(coreAuth&&await coreAuth.handle(req,res,path,method,ip))return true;
      if(corePayments&&await corePayments.handle(req,res,path,method,ip))return true;
      if(method==='GET'&&path==='/api/events'){rate(ip+':public-events',300,60000);send(res,200,bridge?.events?.()||emptyEventFeed(now()));return true;}
      if(method==='GET'&&path==='/api/rankings'){rate(ip+':public-rankings',120,60000);send(res,200,bridge?.rankings?.()||createRankingFeed({now}).read(false));return true;}
      if(method==='GET'&&path.startsWith('/api/rankings/skin/')){
        const texture=path.match(/^\/api\/rankings\/skin\/([a-f0-9]{32,128})\.png$/)?.[1];
        if(!texture||!bridge?.rankingSkinAllowed?.(texture))fail(404,'Skin nie jest dostępny w rankingu.');
        rate(ip+':ranking-skin',120,60000);let bytes;try{bytes=await skinPng(texture);}catch{fail(502,'Skin jest chwilowo niedostępny.');}
        res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff'});res.end(bytes);return true;
      }
      if (method === 'GET' && path === '/api/shop') {
        const recent = coreV1?[]:db.prepare(`SELECT o.items,o.amount,o.paid_at,p.nickname FROM orders o JOIN players p ON p.uuid=o.uuid
          WHERE o.status='fulfilled' ORDER BY o.paid_at DESC LIMIT 4`).all();
        send(res, 200, { loginMode:coreV1?'core-v1':'legacy',loginProvider:coreAuth?.provider||'code',loginEnabled: coreAuth?coreAuth.enabled:coreEnabled, paymentsEnabled: corePayments?corePayments.enabledFor(req):ready(), paymentTest:corePayments?corePayments.testMode&&(corePayments.enabledFor(req)||corePayments.guestReady()):false, guestCheckoutEnabled:corePayments?.guestReady()===true, confirmationMail:!!corePayments&&corePayments.mailState().status!=='off', promotion:bridge?.promotion?.()||null, recent: coreV1?recentPurchases(db):recent.map(p => ({ nickname: p.nickname, amountGrosze: p.amount, paidAt: p.paid_at, items: JSON.parse(p.items).map(i => i.name) })) });
      } else if(method==='GET'&&path.startsWith('/api/shop/skin/')){
        const texture=path.match(/^\/api\/shop\/skin\/([a-f0-9]{32,128})\.png$/)?.[1];
        if(!coreV1||!texture||!publicSkinAllowed(db,texture))fail(404,'Skin kupującego nie jest dostępny.');
        rate(ip+':public-skin',120,60000);
        let bytes;try{bytes=await skinPng(texture);}catch{fail(502,'Skin jest chwilowo niedostępny.');}
        res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'public, max-age=86400, immutable','X-Content-Type-Options':'nosniff'});res.end(bytes);
      } else if (method === 'GET' && path === '/api/me') {
        const s = session(req); send(res, 200, { player: publicProfile(s.uuid), csrf: s.csrf, sessionExpiresAt: s.expires_at, serverTime: now() });
      } else if (method === 'POST' && path === '/api/auth/start') {
        if (!coreEnabled) fail(503, 'Logowanie będzie dostępne po połączeniu strony z serwerem Minecraft.');
        rate(ip + ':login', 8, 600000);
        const data = await body(req), name = String(data.nickname || '').trim();
        if (!nicknamePattern.test(name)) fail(400, 'Nick musi mieć 3–16 znaków: litery, cyfry lub _.');
        const token = random(), code = randomBytes(6).toString('hex').toUpperCase();
        transaction(db, () => {
          db.prepare('DELETE FROM challenges WHERE expires_at<=? OR token_hash=?').run(now(), hash(readCookie(req, 'rawcraft_login')));
          db.prepare('DELETE FROM sessions WHERE expires_at<=?').run(now());
          db.prepare('INSERT INTO challenges VALUES(?,?,?,?,NULL)').run(hash(token), code, name, now() + 300000);
        });
        cookie(res, 'rawcraft_login', token, 300); send(res, 200, { code, command: '/www ' + code, expiresAt: now() + 300000 });
      } else if (method === 'POST' && path === '/api/auth/poll') {
        const token = readCookie(req, 'rawcraft_login');
        const challenge = token && db.prepare('SELECT * FROM challenges WHERE token_hash=? AND expires_at>?').get(hash(token), now());
        if (!challenge) fail(410, 'Kod wygasł. Wygeneruj nowy.');
        if (!challenge.uuid) { send(res, 200, { pending: true }); return true; }
        const sessionToken = random(), csrf = random(), expiresAt = now() + SESSION_MS;
        transaction(db, () => {
          const old = readCookie(req, 'rawcraft_session');
          if (old) db.prepare('DELETE FROM sessions WHERE token_hash=?').run(hash(old));
          db.prepare('DELETE FROM sessions WHERE uuid=?').run(challenge.uuid);
          db.prepare('INSERT INTO sessions VALUES(?,?,?,?)').run(hash(sessionToken), challenge.uuid, csrf, expiresAt);
          db.prepare('DELETE FROM challenges WHERE token_hash=?').run(hash(token));
        });
        cookie(res, 'rawcraft_login', '', 0); cookie(res, 'rawcraft_session', sessionToken, SESSION_SECONDS);
        send(res, 200, { player: publicProfile(challenge.uuid), csrf, sessionExpiresAt: expiresAt, serverTime: now() });
      } else if (method === 'POST' && path === '/api/auth/logout') {
        const s = session(req, true); db.prepare('DELETE FROM sessions WHERE token_hash=?').run(s.token_hash);
        cookie(res, 'rawcraft_session', '', 0); send(res, 200, { ok: true });
      } else if (method === 'POST' && path === '/api/core/login') {
        core(req); const data = await body(req);
        transaction(db, () => {
          const challenge = db.prepare('SELECT * FROM challenges WHERE code=? AND expires_at>?').get(String(data.code || ''), now());
          if (!challenge || challenge.uuid || String(data.nickname).toLowerCase() !== challenge.nickname.toLowerCase()) fail(400, 'Kod jest niepoprawny, wykorzystany albo wygasł.');
          const uuid = savePlayer(data);
          db.prepare('UPDATE challenges SET uuid=? WHERE token_hash=?').run(uuid, challenge.token_hash);
        });
        send(res, 200, { ok: true });
      } else if (method === 'POST' && path === '/api/core/profile') {
        core(req); const uuid = savePlayer(await body(req)); send(res, 200, { ok: true, uuid });
      } else if (method === 'GET' && path === '/api/orders') {
        const s=session(req);send(res,200,readOrderHistory(db,'legacy',s.uuid,url.searchParams,now()));
      } else if (method === 'POST' && path === '/api/orders') {
        const s = session(req, true); rate(ip + ':order', 12, 600000);
        if (!ready()) fail(503, 'Płatności są chwilowo niedostępne. Spróbuj później.');
        const data = await body(req);
        if (!uuidPattern.test(data.requestKey || '')) fail(400, 'Niepoprawny identyfikator zamówienia.');
        const existing = db.prepare('SELECT * FROM orders WHERE uuid=? AND request_key=?').get(s.uuid, data.requestKey);
        if (existing) { send(res, 200, orderSummary(existing)); return true; }
        let items;
        if (topupSettings.enabled) {
          if (data.consents?.documents !== true || data.consents?.immediate !== true) fail(400, 'Potwierdź wymagane oświadczenia przed płatnością.');
          if (data.consents.version !== legalSettings.version) fail(409, 'Dokumenty zostały zaktualizowane. Odśwież stronę i zapoznaj się z nimi ponownie.');
          if (data.items !== undefined) fail(400, 'Sklep obsługuje wyłącznie doładowania portfela.');
          let quote;
          try { quote = globalThis.RawCraftTopups.quote(data.amountGrosze, topupSettings); }
          catch { fail(400, 'Kwota doładowania jest niepoprawna.'); }
          items = [{ id: 'wallet-topup', type: 'wallet_topup', name: 'Doładowanie portfela', quantity: 1, priceGrosze: quote.amountGrosze, walletCreditGrosze: quote.walletCreditGrosze, bonusGrosze: quote.bonusGrosze, totalCreditGrosze: quote.totalCreditGrosze }];
        } else {
          if (!Array.isArray(data.items) || !data.items.length || data.items.length > 20) fail(400, 'Niepoprawny koszyk.');
          const seen = new Set();
          items = data.items.map(item => {
          const p = catalog.find(p => p.id === item.id);
          if (!p || seen.has(p.id) || !integer(item.quantity, 10) || item.quantity < 1 || !Number.isFinite(p.price) || p.price <= 0) fail(400, 'Produkt albo ilość są niepoprawne.');
          seen.add(p.id); return { id: p.id, name: p.name, quantity: item.quantity, priceGrosze: Math.round(p.price * 100) };
          });
        }
        const amount = items.reduce((sum, p) => sum + p.priceGrosze * p.quantity, 0);
        if (!integer(amount, 1000000) || !amount) fail(400, 'Niepoprawna kwota zamówienia.');
        const id = randomUUID();
        transaction(db, () => {
          db.prepare('INSERT INTO orders(id,uuid,request_key,amount,items,status,created_at) VALUES(?,?,?,?,?,?,?)').run(id, s.uuid, data.requestKey, amount, JSON.stringify(items), 'creating', now());
          if (topupSettings.enabled) db.prepare('INSERT INTO order_consents VALUES(?,?,?,?,?,?,?,?,?)').run(id, legalSettings.version, now(), 1, 1, globalThis.RawCraftTopups.consentCopy.documents, globalThis.RawCraftTopups.consentCopy.immediate, legalSettings.termsText, legalSettings.privacyText);
        });
        try {
          const result = await createPayment({ id, amount }, payment, fetcher);
          const prior = db.prepare('SELECT transaction_id FROM orders WHERE id=?').get(id);
          if (prior.transaction_id && prior.transaction_id !== result.transactionId) throw Error('Niezgodna transakcja.');
          db.prepare("UPDATE orders SET transaction_id=?,payment_url=?,status=CASE WHEN status='creating' THEN 'pending' ELSE status END WHERE id=?").run(result.transactionId, result.url, id);
        } catch {
          // A timeout is ambiguous: keep the control ID for a later signed webhook. Never retry generation automatically.
          db.prepare("UPDATE orders SET status='verification' WHERE id=? AND status='creating'").run(id);
          fail(502, 'Nie udało się pobrać linku płatności. Sprawdź status zamówienia przed ponowną próbą.');
        }
        send(res, 201, orderSummary(db.prepare('SELECT * FROM orders WHERE id=?').get(id)));
      } else if (method === 'GET' && /^\/api\/orders\/[0-9a-f-]+$/.test(path)) {
        const s = session(req), order = db.prepare('SELECT * FROM orders WHERE id=? AND uuid=?').get(path.split('/').pop(), s.uuid);
        if (!order) fail(404, 'Nie znaleziono zamówienia.'); send(res, 200, orderSummary(order));
      } else if (method === 'POST' && path === '/api/payments/paybylink/notify') {
        if (!paymentKeysConfigured) fail(503, 'Płatności nie są skonfigurowane.');
        const data = await body(req);
        if (!verifyPayment(data, payment.secret)) fail(403, 'Niepoprawny podpis.');
        if(corePayments?.notify(data)){
          res.writeHead(200,{'Content-Type':'text/plain','Cache-Control':'no-store'});res.end('OK');return true;
        }
        transaction(db, () => {
          const order = db.prepare('SELECT * FROM orders WHERE id=?').get(data.control || '');
          if (!order || Math.round(data.amountPaid * 100) !== order.amount || Math.abs(data.amountPaid * 100 - order.amount) > 0.0001 || order.transaction_id && order.transaction_id !== data.transactionId) fail(409, 'Niezgodna transakcja.');
          db.prepare("UPDATE orders SET status=CASE WHEN status='fulfilled' THEN status ELSE 'paid' END, transaction_id=?,paid_at=COALESCE(paid_at,?) WHERE id=?").run(data.transactionId, now(), order.id);
        });
        res.writeHead(200, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' }); res.end('OK');
      } else if (method === 'GET' && path === '/api/core/orders') {
        core(req);
        const orders = db.prepare("SELECT id,uuid,items,amount,paid_at FROM orders WHERE status='paid' ORDER BY paid_at LIMIT 50").all();
        send(res, 200, { orders: orders.map(o => ({ id: o.id, uuid: o.uuid, items: JSON.parse(o.items), amountGrosze: o.amount, paidAt: o.paid_at })) });
      } else if (method === 'POST' && path === '/api/core/orders/ack') {
        core(req); const data = await body(req);
        if (typeof data.receipt !== 'string' || !data.receipt.trim() || data.receipt.length > 200) fail(400, 'Wymagane potwierdzenie core.');
        transaction(db, () => {
          const o = db.prepare('SELECT * FROM orders WHERE id=?').get(data.id || '');
          if (!o || !['paid', 'fulfilled'].includes(o.status)) fail(409, 'Zamówienie nie jest opłacone.');
          if (o.status === 'fulfilled' && o.receipt !== data.receipt) fail(409, 'Inne potwierdzenie realizacji.');
          if (data.player && data.player.uuid?.toLowerCase() !== o.uuid) fail(400, 'Niezgodny gracz.');
          if (data.player) savePlayer(data.player);
          db.prepare("UPDATE orders SET status='fulfilled',fulfilled_at=COALESCE(fulfilled_at,?),receipt=? WHERE id=?").run(now(), data.receipt, o.id);
        });
        send(res, 200, { ok: true });
      } else fail(404, 'Nie znaleziono operacji.');
    } catch (error) {
      send(res, error.status || 500, { error: error.status ? error.message : 'Wystąpił błąd serwera. Spróbuj ponownie później.' });
    }
    return true;
  };
  return Object.assign(handle,{syncNotifications:()=>notifications?.syncEvents(),fulfill:()=>corePayments?.fulfill(),adminPage:createAdminPageGuard({authorize:coreAuth?.authorizeAdmin,enabled:!!content&&env.CORE_LOGIN_OWNER==='discord',rate,ip:clientIp})});
}
