import {createReadStream,statSync,readFileSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {publicPageHeaders} from './security-headers.mjs';

const pages=new Set(['/','/sklep','/regulamin','/faq','/kontakt','/aktualnosci','/plan','/polityka-prywatnosci']);
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.ico':'image/x-icon','.woff2':'font/woff2'};
export function serveSite(req,res,root,seo,adminAllowed=false){
  const missing=()=>{res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:'Nie znaleziono strony');};
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'}).end();return;}
  try{
    if(!req.url.startsWith('/')||req.url.startsWith('//')){missing();return;}
    const url=new URL(req.url,'http://localhost'),pathname=decodeURIComponent(url.pathname),canonical=pathname==='/'?'/':pathname.replace(/\/+$/,'');
    if(pathname.includes('\0')||pathname.includes('\\')||pathname.split('/').some(p=>p.startsWith('.'))){missing();return;}
    if(['/admin','/admin/','/admin.html'].includes(pathname)&&adminAllowed!==true){res.writeHead(303,{Location:'/','Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow','Vary':'Cookie'}).end();return;}
    if(['/admin/','/admin.html'].includes(pathname)){res.writeHead(308,{Location:'/admin','Cache-Control':'private, no-store','Vary':'Cookie'}).end();return;}
    if(pathname==='/admin'){
      const html=readFileSync(resolve(root,'admin.html'),'utf8');
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','Vary':'Cookie','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' blob:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"});res.end(req.method==='HEAD'?undefined:html);return;
    }
    if(canonical==='/rankingi'){res.writeHead(308,{Location:'/', 'Cache-Control':'no-store'}).end();return;}
    if(pathname==='/index.html'){res.writeHead(308,{Location:'/'+url.search,'Cache-Control':'no-store'}).end();return;}
    if(seo&&['/robots.txt','/sitemap.xml'].includes(pathname)){
      const xml=pathname==='/sitemap.xml';res.writeHead(200,{'Content-Type':xml?'application/xml; charset=utf-8':'text/plain; charset=utf-8','Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:xml?seo.sitemap():seo.robots());return;
    }
    if(pages.has(canonical)&&pathname!==canonical){res.writeHead(308,{Location:canonical+url.search,'Cache-Control':'no-store'}).end();return;}
    const document=pages.has(pathname),file=resolve(root,'.'+(document?'/index.html':pathname));
    if(file.toLowerCase()===resolve(root,'admin.html').toLowerCase()){missing();return;}
    if(document&&seo){const page=seo.render(url.href);res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','X-Robots-Tag':page.robots,...publicPageHeaders(page.html)});res.end(req.method==='HEAD'?undefined:page.html);return;}
    if(file!==root&&!file.startsWith(root+sep)){missing();return;}
    const stat=statSync(file),extension=extname(file);
    if(!stat.isFile()){missing();return;}
    const headers={'Content-Type':types[extension]||'application/octet-stream','X-Content-Type-Options':'nosniff','Content-Length':stat.size};
    if(document||extension==='.html'){headers['Cache-Control']='no-cache';Object.assign(headers,publicPageHeaders(readFileSync(file,'utf8')));}
    else if(types[extension]){
      // Cache only public files. Account, checkout and CMS responses use their own handlers.
      const etag=`W/"${stat.size.toString(16)}-${Math.trunc(stat.mtimeMs).toString(16)}"`;
      headers.ETag=etag;
      headers['Last-Modified']=stat.mtime.toUTCString();
      headers['Cache-Control']=['.js','.css'].includes(extension)?'public, max-age=0, must-revalidate':'public, max-age=86400';
      const match=req.headers['if-none-match'],modified=req.headers['if-modified-since'];
      const unchanged=match?match.split(',').some(tag=>tag.trim()==='*'||tag.trim().replace(/^W\//,'')===etag.replace(/^W\//,'')):
        modified&&Number.isFinite(Date.parse(modified))&&Math.floor(stat.mtimeMs/1000)*1000<=Date.parse(modified);
      if(unchanged){delete headers['Content-Length'];res.writeHead(304,headers);res.end();return;}
    }
    res.writeHead(200,headers);
    if(req.method==='HEAD'){res.end();return;}
    const stream=createReadStream(file);stream.on('error',()=>res.destroy());stream.pipe(res);
  }catch{missing();}
}
