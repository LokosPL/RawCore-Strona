// Podgląd projektu bez korzystania z produkcyjnego .env, bazy i kluczy.
Object.assign(process.env,{
  HOST:'127.0.0.1',PORT:'3220',PUBLIC_ORIGIN:'http://127.0.0.1:3220',DATABASE_PATH:':memory:',
  CORE_LOGIN_MODE:'core-v1',CORE_TRANSPORT:'https',CORE_API_URL:'',CORE_API_KEY:'',CORE_API_SECRET:'',
  PAYMENTS_ENABLED:'false',PAYBYLINK_SHOP_ID:'',PAYBYLINK_SECRET:''
});
await import('./server.mjs');
