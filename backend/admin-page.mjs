export function isAdminPage(input){
  try{return['/admin','/admin/','/admin.html'].includes(decodeURIComponent(new URL(input,'http://localhost').pathname));}catch{return false;}
}
// Weryfikacja dokumentu odbywa się przed odczytaniem i wysłaniem HTML panelu.
export function createAdminPageGuard({authorize,enabled,rate,ip}){
  return async function(req,res){
    if(!isAdminPage(req.url))return false;
    const headers={'Cache-Control':'private, no-store','Vary':'Cookie','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff'};
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{...headers,Allow:'GET, HEAD'}).end();return'handled';}
    try{
      rate(ip(req)+':admin-page',40,60000);
      if(!enabled||!authorize){res.writeHead(303,{...headers,Location:'/'}).end();return'handled';}
      await authorize(req);
      return'allowed';
    }catch(error){
      if([401,403].includes(error.status)){res.writeHead(303,{...headers,Location:error.status===401?'/?konto=logowanie':'/'}).end();return'handled';}
      res.writeHead(error.status===429?429:503,{...headers,'Content-Type':'text/plain; charset=utf-8'});
      res.end(req.method==='HEAD'?undefined:error.status===429?'Zbyt wiele prób. Spróbuj ponownie za chwilę.':'Nie można teraz potwierdzić uprawnień. Spróbuj ponownie później.');return'handled';
    }
  };
}
