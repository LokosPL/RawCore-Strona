import {transaction} from './store.mjs';
export const PENDING_RETENTION_MS=3*24*60*60*1000;
// Only list visibility changes. Signed late payments still settle against the original order.
export function orderVisibilitySql(table='core_topup_orders'){
  if(!['core_topup_orders','orders'].includes(table))throw Error('Nieznana lista zamówień.');
  return `NOT(status='pending' AND paid_at IS NULL AND (created_at<=?${table==='core_topup_orders'?' OR EXISTS(SELECT 1 FROM order_list_removals r WHERE r.order_id=core_topup_orders.id)':''}))`;
}
export function removePendingOrder(db,id,actor,now=Date.now()){
  return transaction(db,()=>{
    const order=db.prepare('SELECT id,nickname,status,paid_at FROM core_topup_orders WHERE id=?').get(id);
    if(!order)throw Object.assign(Error('Nie znaleziono płatności.'),{status:404});
    if(order.status!=='pending'||order.paid_at!==null)throw Object.assign(Error('Możesz usunąć tylko płatność oczekującą na wpłatę. Odśwież listę.'),{status:409});
    const inserted=db.prepare('INSERT OR IGNORE INTO order_list_removals VALUES(?,?,?)').run(id,now,actor.accountId);
    if(inserted.changes)db.prepare('INSERT INTO cms_audit(action,actor,nickname,created_at,detail) VALUES(?,?,?,?,?)').run('orders.hidden',actor.accountId,actor.nickname,now,JSON.stringify({orderId:id,player:order.nickname}));
    return{ok:true};
  });
}
const invalid=()=>{throw Object.assign(Error('Niepoprawna strona historii. Odśwież historię doładowań.'),{status:400});};
const idPattern=/^[0-9a-f-]{36}$/;

// Wyłącznie odczyt danych właściciela sesji; bez kluczy, adresów bramki i danych operatora.
export function readOrderHistory(db,kind,owner,params,now=Date.now()){
  if(!['core','legacy'].includes(kind))throw Error('Nieznany rodzaj konta.');
  const table=kind==='core'?'core_topup_orders':'orders',column=kind==='core'?'account_id':'uuid';
  const cursor=params.get('cursor');let before=null;
  if(cursor!==null){
    if(cursor.length>160||!/^[A-Za-z0-9_-]+$/.test(cursor))invalid();
    try{before=JSON.parse(Buffer.from(cursor,'base64url').toString('utf8'));}catch{invalid();}
    if(!before||!Number.isSafeInteger(before.at)||before.at<0||!idPattern.test(before.id||''))invalid();
  }
  const fields=kind==='core'?'id,status,amount,bonus,total,test_mode,created_at,paid_at,fulfilled_at':'id,status,amount,items,created_at,paid_at,fulfilled_at';
  const clause=before?' AND (created_at<? OR (created_at=? AND id<?))':'';
  const cutoff=now-PENDING_RETENTION_MS;
  const rows=db.prepare(`SELECT ${fields} FROM ${table} WHERE ${column}=? AND ${orderVisibilitySql(table)}${clause} ORDER BY created_at DESC,id DESC LIMIT 11`)
    .all(...(before?[owner,cutoff,before.at,before.at,before.id]:[owner,cutoff]));
  const page=rows.slice(0,10),last=page.at(-1);
  return {orders:page.map(o=>{
    const items=kind==='legacy'?JSON.parse(o.items):[];
    return {id:o.id,status:o.status,amountGrosze:o.amount,
      bonusGrosze:kind==='core'?o.bonus:items.reduce((n,i)=>n+(i.bonusGrosze||0),0),
      totalCreditGrosze:kind==='core'?o.total:items.reduce((n,i)=>n+(i.totalCreditGrosze||0),0),
      test:kind==='core'&&o.test_mode===1,createdAt:o.created_at,paidAt:o.paid_at,fulfilledAt:o.fulfilled_at};
  }),nextCursor:rows.length>10?Buffer.from(JSON.stringify({at:last.created_at,id:last.id})).toString('base64url'):null};
}
