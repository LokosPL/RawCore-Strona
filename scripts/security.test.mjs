import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { verifyPayment, createPayment, equalSecret } from '../backend/paybylink.mjs';
import { adminRole } from '../backend/admin-policy.mjs';
import { inlineScriptHashes, publicPageHeaders } from '../backend/security-headers.mjs';
import { serveSite } from '../backend/static-site.mjs';

const SECRET = 'sekret-testowy';
function notification(overrides = {}) {
  const body = { transactionId: 'TR-1', control: 'zam-1', email: '', amountPaid: 25, notificationAttempt: 1, paymentType: 'blik', apiVersion: 1, ...overrides };
  const fields = [SECRET, body.transactionId, body.control ?? '', body.email ?? '', body.amountPaid.toFixed(2), body.notificationAttempt, body.paymentType, body.apiVersion];
  body.signature = createHash('sha256').update(fields.join('|')).digest('hex');
  return body;
}

test('Paybylink: przyjmuje poprawnie podpisane powiadomienie', () => {
  assert.equal(verifyPayment(notification(), SECRET), true);
});

test('Paybylink: odrzuca zmienioną kwotę, zamówienie, zły sekret i brak podpisu', () => {
  const body = notification();
  assert.equal(verifyPayment({ ...body, amountPaid: 2500 }, SECRET), false);
  assert.equal(verifyPayment({ ...body, control: 'zam-2' }, SECRET), false);
  assert.equal(verifyPayment(body, 'inny-sekret'), false);
  assert.equal(verifyPayment({ ...body, signature: undefined }, SECRET), false);
  assert.equal(verifyPayment({ ...body, amountPaid: -1 }, SECRET), false);
  assert.equal(verifyPayment({ ...body, amountPaid: Number.NaN }, SECRET), false);
  assert.equal(verifyPayment(null, SECRET), false);
});

test('Paybylink: porównanie sekretów nie przyjmuje innych typów ani długości', () => {
  assert.equal(equalSecret('abc', 'abc'), true);
  assert.equal(equalSecret('abc', 'abcd'), false);
  assert.equal(equalSecret(undefined, 'abc'), false);
});

test('Paybylink: odrzuca adres płatności spoza operatora', async () => {
  const settings = { shopId: 1, secret: SECRET, origin: 'https://www.rawcraft.pl' };
  const order = { id: 'zam-1', amount: 2500 };
  const fake = url => async () => ({ ok: true, json: async () => ({ transactionId: 'T', url }) });
  await assert.rejects(createPayment(order, settings, fake('https://evil.example/pay')));
  await assert.rejects(createPayment(order, settings, fake('http://secure.paybylink.pl/pay')));
  const ok = await createPayment(order, settings, fake('https://secure.paybylink.pl/pay/T'));
  assert.equal(ok.url, 'https://secure.paybylink.pl/pay/T');
});

test('Panel admina: tylko dokładne rangi Właściciel i Admin', () => {
  assert.equal(adminRole('Właściciel'), 'Właściciel');
  assert.equal(adminRole(' admin '), 'Admin');
  assert.equal(adminRole('Moderator'), null);
  assert.equal(adminRole('Admin2'), null);
  assert.equal(adminRole(null), null);
});

test('CSP: skrót obejmuje tylko wykonywane skrypty w treści strony', () => {
  const html = '<script>boot()</script><script type="application/ld+json">{"a":1}</script><script src="app.js"></script>';
  const expected = `'sha256-${createHash('sha256').update('boot()').digest('base64')}'`;
  assert.deepEqual(inlineScriptHashes(html), [expected]);
  const headers = publicPageHeaders(html);
  assert.match(headers['Content-Security-Policy'], new RegExp(`script-src 'self' ${expected.replace(/[+/]/g, '\\$&')};`));
  assert.match(headers['Content-Security-Policy'], /frame-ancestors 'none'/);
  assert.doesNotMatch(headers['Content-Security-Policy'], /script-src[^;]*unsafe-inline/);
  assert.equal(headers['X-Frame-Options'], 'DENY');
});

function call(root, url) {
  return new Promise(resolve => {
    const res = {
      status: 0, headers: {}, body: '',
      writeHead(status, headers = {}) { this.status = status; this.headers = headers; return this; },
      end(chunk) { if (chunk) this.body += chunk; resolve(this); },
      on() { return this; }, once() { return this; }, emit() { return true; }, write(chunk) { this.body += chunk; return true; },
      destroy() { resolve(this); }
    };
    serveSite({ method: 'HEAD', url, headers: {} }, res, root, null);
  });
}

test('Pliki statyczne: strony mają nagłówki bezpieczeństwa, ścieżki poza katalogiem są blokowane', async () => {
  const root = mkdtempSync(join(tmpdir(), 'rawcraft-site-'));
  mkdirSync(join(root, 'assets'));
  writeFileSync(join(root, 'index.html'), '<html><script>x()</script></html>');
  writeFileSync(join(root, 'admin.html'), 'admin');
  writeFileSync(join(root, 'assets', 'a.css'), 'body{}');
  const page = await call(root, '/');
  assert.equal(page.status, 200);
  assert.ok(page.headers['Content-Security-Policy']);
  assert.equal((await call(root, '/../etc/passwd')).status, 404);
  assert.equal((await call(root, '/%2e%2e/%2e%2e/etc/passwd')).status, 404);
  assert.equal((await call(root, '/.env')).status, 404);
  assert.equal((await call(root, '/admin.html')).status, 303);
  assert.equal((await call(root, '/assets/a.css')).status, 200);
});
