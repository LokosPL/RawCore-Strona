import test from 'node:test';
import assert from 'node:assert/strict';
import {recoveryBanner, recoveryWindow} from '../backend/recovery-banner.mjs';

const start = Date.UTC(2026, 11, 9, 16);
const end = start + 3600000;
const row = `nask-20261209 ${start} ${end} 500 29044\n`;

test('shows only an active compensation with the actual reward and outage', () => {
  assert.equal(recoveryBanner(row, start - 1), '');
  assert.match(recoveryBanner(row, start), /5 RC w Lobby/);
  assert.match(recoveryBanner(row, end - 1), /8 godz. 4 min/);
  assert.match(recoveryBanner(row, end - 1), /post=rekompensata-nask-20261209/);
  assert.equal(recoveryBanner(row, end), '');
});

test('omits invalid data from the public page', () => {
  assert.equal(recoveryWindow(row.replace('500', '900'), start), null);
  assert.equal(recoveryWindow(row.replace('nask', '<b>'), start), null);
  assert.equal(recoveryWindow(row.replace(String(end), String(end + 1)), start), null);
});
