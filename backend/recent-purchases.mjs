// Publiczny podglad tylko dostarczonych rzeczywistych doladowan. Bez danych platnika i identyfikatorow kont.
const latest=`SELECT account_id,nickname,amount,paid_at,fulfilled_at,created_at,id FROM core_topup_orders
 WHERE status='fulfilled' AND test_mode=0
 ORDER BY fulfilled_at DESC,paid_at DESC,created_at DESC,id DESC LIMIT 8`;
const validTexture=value=>typeof value==='string'&&/^[a-f0-9]{32,128}$/.test(value);
export function recentPurchases(db){
  return db.prepare(`SELECT o.nickname,o.amount,o.paid_at,s.texture FROM (${latest}) o
    LEFT JOIN core_skins s ON s.account_id=o.account_id
    ORDER BY o.fulfilled_at DESC,o.paid_at DESC,o.created_at DESC,o.id DESC`).all().map(o=>({
      nickname:o.nickname,amountGrosze:o.amount,paidAt:o.paid_at,items:['Doładowanie portfela'],
      skinUrl:validTexture(o.texture)?'/api/shop/skin/'+o.texture+'.png':null
    }));
}
export function publicSkinAllowed(db,texture){
  return validTexture(texture)&&!!db.prepare(`SELECT 1 FROM (${latest}) o JOIN core_skins s ON s.account_id=o.account_id WHERE s.texture=? LIMIT 1`).get(texture);
}
