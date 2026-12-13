import { createHash } from 'node:crypto';

// Nagłówki bezpieczeństwa dla publicznych stron HTML.
// Jedyny skrypt w treści strony (krótki skrypt startowy w index.html) jest dopuszczony po skrócie SHA-256,
// liczonym z dokumentu, który faktycznie wychodzi do przeglądarki. Zmiana tego skryptu nie wymaga więc ręcznej
// aktualizacji polityki. Wszystkie pozostałe skrypty muszą pochodzić z tej samej domeny.
const INLINE_SCRIPT = /<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi;

export function inlineScriptHashes(html) {
  const hashes = new Set();
  for (const match of String(html).matchAll(INLINE_SCRIPT)) {
    const attributes = match[1] || '';
    if (/\bsrc\s*=/i.test(attributes)) continue;
    // Bloki danych (np. JSON-LD) nie są wykonywane i nie podlegają script-src.
    const type = attributes.match(/\btype\s*=\s*["']?([^"'\s>]+)/i)?.[1]?.toLowerCase();
    if (type && !['text/javascript', 'module', 'application/javascript'].includes(type)) continue;
    hashes.add(`'sha256-${createHash('sha256').update(match[2], 'utf8').digest('base64')}'`);
  }
  return [...hashes];
}

export function publicPageHeaders(html) {
  const scripts = ["'self'", ...inlineScriptHashes(html)].join(' ');
  const policy = [
    "default-src 'self'",
    `script-src ${scripts}`,
    // Skrypty strony ustawiają atrybut style (motywy promocji), dlatego style w treści są dozwolone.
    "style-src 'self' 'unsafe-inline'",
    // Obrazy w aktualnościach mogą pochodzić z zewnętrznych adresów HTTPS podanych w panelu.
    "img-src 'self' data: blob: https:",
    "font-src 'self'",
    // Status serwera Minecraft jest pobierany bezpośrednio z mcstatus.io.
    "connect-src 'self' https://api.mcstatus.io",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'"
  ].join('; ');
  return {
    'Content-Security-Policy': policy,
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    'Cross-Origin-Opener-Policy': 'same-origin'
  };
}
