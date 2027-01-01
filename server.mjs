import http from 'node:http';
import { resolve } from 'node:path';
import { readFileSync,existsSync } from 'node:fs';
import { serveSite } from './backend/static-site.mjs';
import { createSeoRenderer } from './backend/seo.mjs';
import { openStore } from './backend/store.mjs';
import { createApi } from './backend/api.mjs';
import { createCoreBridge } from './backend/core-bridge.mjs';
import { readConfig } from './scripts/check-config.mjs';
import { createContentStore } from './backend/content-store.mjs';
import { createPanelNews } from './backend/panel-news.mjs';
import { createNewsNudge } from './backend/news-nudge.mjs';
import { createVoiceDownloads } from './backend/voicechat.mjs';
import { createDiscordInvite } from './backend/discord-invite.mjs';
import { createDuelsPage } from './backend/duels.mjs';
import { createModesPage } from './backend/modes.mjs';
const root = resolve('dist');
const port = Number(process.env.PORT || 3214);
const db = openStore(process.env.DATABASE_PATH || 'data/rawcraft.sqlite');
const configuration = readConfig();
const content=createContentStore({db,configuration,root});
const document=readFileSync(resolve(root,'index.html'),'utf8');
let seoRevision=null,seoCache;
function currentSeo(){const revision=content.revision();if(revision!==seoRevision){seoCache=createSeoRenderer({html:document,configuration:content.configuration()});seoRevision=revision;}return seoCache;}
const seo={render:input=>currentSeo().render(input),sitemap:()=>currentSeo().sitemap(),robots:()=>currentSeo().robots()};
const assets=['kafelek-aktualnosci-v1.webp','kafelek-wydarzenia-v1.webp','podstrona-sklep-v1.webp','podstrona-regulamin-v1.webp','podstrona-faq-v1.webp','podstrona-kontakt-v1.webp',"ogloszenie-ghasty-v1.webp","ogloszenie-wydarzenia-v1.webp","ogloszenie-techniczne-v1.webp","ogloszenie-nowy-sezon-v1.webp","ogloszenie-spolecznosc-v1.webp"].filter(name=>existsSync(resolve(root,'assets',name))).map(name=>'assets/'+name);
const transport=process.env.CORE_TRANSPORT||'https';
if(!['https','bridge'].includes(transport))throw Error('CORE_TRANSPORT: dozwolone https albo bridge.');
if(transport==='bridge'&&(process.env.PUBLIC_ORIGIN!=='https://www.rawcraft.pl'||process.env.CORE_LOGIN_MODE!=='core-v1'))throw Error('Most wymaga HTTPS strony i CORE_LOGIN_MODE=core-v1.');
const discordInvite=createDiscordInvite({db,fallback:configuration.discordUrl||''});
const bridge=transport==='bridge'?createCoreBridge({key:process.env.CORE_API_KEY,onDiscord:discordInvite.accept}):null;
const panelNews=createPanelNews({db,content,key:process.env.CORE_API_KEY});
const voiceDownloads=createVoiceDownloads();
const modesPage=createModesPage({db});
const duelsPage=createDuelsPage({db,key:process.env.CORE_API_KEY,onMode:modesPage.accept,hidden:modesPage.hidden});
// Podstrony konkretnych trybów: ukrytego trybu nie ma też pod jego adresem.
const modePages=new Set(['duels','survival']);
const newsNudge=createNewsNudge({db,content,key:process.env.CORE_API_KEY});
const api = createApi({ db, catalog: configuration.products, topupSettings: configuration.topup, legalSettings: configuration.legal, bridge, content, assets });
const server = http.createServer(async (req,res) => {
  if (bridge && await bridge.handle(req,res)) return;
  if (discordInvite.handle(req,res)) return;
  if (await panelNews(req,res)) return;
  if (await newsNudge(req,res)) return;
  if (await voiceDownloads.handle(req,res)) return;
  if (await duelsPage.handle(req,res)) return;
  if (modesPage.handle(req,res)) return;
  const modePath=(req.url||'').split('?')[0].replace(/^\/|\/$/g,'');
  if(['GET','HEAD'].includes(req.method)&&modePages.has(modePath)&&modesPage.hidden(modePath)){res.writeHead(302,{Location:'/tryby','Cache-Control':'no-store'}).end();return;}
  const adminPage=await api.adminPage(req,res);
  if(adminPage){if(adminPage==='allowed')serveSite(req,res,root,seo,true);return;}
  if (await api(req, res)) return;
  if(new URL(req.url,'http://localhost').pathname==='/content-data.js'){
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'}).end();return;}
    const data=JSON.stringify(content.publicContent()).replace(/[<>&\u2028\u2029]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));
    res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:'window.RAWCRAFT_PUBLIC_CONTENT='+data+';window.RAWCRAFT_DUELS='+(duelsPage.open&&!modesPage.hidden('duels'))+';window.RAWCRAFT_MODES='+JSON.stringify(modesPage.view()).replace(/[<>&\u2028\u2029]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'))+';');return;
  }
  serveSite(req,res,root,seo);
});
server.requestTimeout = 20000;
server.headersTimeout = 10000;
const fulfillmentTimer=setInterval(()=>{api.fulfill()?.catch(()=>{});},5000);fulfillmentTimer.unref();
const notificationTimer=setInterval(()=>{try{api.syncNotifications();}catch{console.error('Nie udało się sprawdzić przypomnień wydarzeń.');}},5000);notificationTimer.unref();
server.listen(port, process.env.HOST || '127.0.0.1', () => console.log(`RawCraft: http://localhost:${port}`));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => {clearInterval(fulfillmentTimer);clearInterval(notificationTimer);bridge?.close();server.close(() => { db.close(); process.exit(0); });});
