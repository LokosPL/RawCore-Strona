import {readFileSync} from 'node:fs';

const windowFile = '/etc/rawcraft/recovery/window';
const validGifts = new Set([100, 200, 300, 500]);
const polishTime = new Intl.DateTimeFormat('pl-PL', {
  hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Warsaw',
});

export function recoveryWindow(row, now) {
  const [id, ...fields] = row.trim().split(/\s+/);
  if (!/^[a-z0-9-]{3,48}$/.test(id) || fields.length !== 4) return null;
  const [start, end, gift, duration] = fields.map(Number);
  if (![start, end, gift, duration].every(Number.isSafeInteger) ||
      start <= 0 || end - start !== 3600000 || now < start || now >= end ||
      !validGifts.has(gift) || duration < 0) return null;
  return {id, end, gift, duration};
}

export function recoveryBanner(row, now) {
  const active = recoveryWindow(row, now);
  if (!active) return '';
  const {id, end, gift, duration} = active;
  const hours = Math.floor(duration / 3600);
  const minutes = Math.floor(duration / 60) % 60;
  const outage = hours > 0 ? `${hours} godz. ${minutes} min` : `${minutes} min`;
  const endLabel = polishTime.format(end);
  return `<aside class="recovery-banner" id="recovery-banner" data-recovery-end="${end}" aria-label="Rekompensata za awarię">
    <div class="recovery-inner">
      <div>
        <strong>RawCraft znów działa ${duration ? `<span>· przerwa ok. ${outage}</span>` : ''}</strong>
        <p><b>${gift / 100} RC w Lobby</b> i <b>×2 RawCoins za aktywną grę</b>. Wejdź na play.rawcraft.pl i zaloguj się w Lobby.</p>
      </div>
      <div class="recovery-actions">
        <time datetime="${new Date(end).toISOString()}" title="Koniec rekompensaty o ${endLabel} czasu polskiego">Do ${endLabel}</time>
        <a href="/aktualnosci?post=rekompensata-${id}">Zasady odbioru <span aria-hidden="true">→</span></a>
      </div>
    </div>
  </aside>`;
}

export function activeRecoveryBanner(now = Date.now()) {
  try {
    const row = readFileSync(windowFile, 'utf8');
    return row.length <= 160 ? recoveryBanner(row, now) : '';
  } catch {
    return '';
  }
}
