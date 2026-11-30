import { createHash, timingSafeEqual } from 'node:crypto';

// Paybylink.pl API 1.3: https://paybylink.pl/dev/
export const sign = (...fields) => createHash('sha256').update(fields.filter(v => v !== undefined && v !== null && v !== '').join('|')).digest('hex');
export function equalSecret(actual, expected) {
  if (typeof actual !== 'string' || typeof expected !== 'string') return false;
  const a = Buffer.from(actual), b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
export function verifyPayment(body, secret) {
  if (!body || typeof body !== 'object' || !Number.isSafeInteger(body.notificationAttempt) || body.notificationAttempt < 1 || !Number.isSafeInteger(body.apiVersion) || body.apiVersion < 1 ||
      typeof body.transactionId !== 'string' || !body.transactionId || typeof body.paymentType !== 'string' ||
      (body.control != null && typeof body.control !== 'string') || (body.email != null && typeof body.email !== 'string') ||
      typeof body.amountPaid !== 'number' || !Number.isFinite(body.amountPaid) || body.amountPaid <= 0) return false;
  // ITN zachowuje WSZYSTKIE pozycje, także pusty e-mail/control (SDK: sprintf).
  // Pomijanie pustych pól dotyczy wyłącznie żądania generate, a nie powiadomień.
  const fields = [secret, body.transactionId, body.control ?? '', body.email ?? '', body.amountPaid.toFixed(2), body.notificationAttempt, body.paymentType, body.apiVersion];
  const expected = createHash('sha256').update(fields.join('|')).digest('hex');
  return equalSecret(body.signature, expected);
}
export async function createPayment(order, settings, fetcher = fetch) {
  const payload = {
    shopId: settings.shopId, price: order.amount / 100, control: order.id,
    description: 'RawCraft — zamówienie ' + order.id,
    ...(order.email?{email:order.email}:{}),
    notifyURL: settings.origin + '/api/payments/paybylink/notify',
    returnUrlSuccess: settings.origin + '/sklep?zamowienie=' + order.id
  };
  payload.signature = sign(settings.secret, payload.shopId, payload.price.toFixed(2), payload.control, payload.description, payload.email||'', payload.notifyURL, payload.returnUrlSuccess);
  const response = await fetcher('https://secure.paybylink.pl/api/v1/transfer/generate', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(12000)
  });
  if (!response.ok) throw new Error('Operator nie przyjął płatności.');
  const result = await response.json();
  if (result.errorCode || typeof result.transactionId !== 'string' || !result.transactionId || typeof result.url !== 'string') throw new Error('Operator nie utworzył płatności.');
  const url = new URL(result.url);
  if (url.protocol !== 'https:' || !['secure.pbl.pl', 'secure.paybylink.pl'].includes(url.hostname) || url.username || url.password || url.port) throw new Error('Niepoprawny adres operatora.');
  return { transactionId: result.transactionId, url: url.href };
}
