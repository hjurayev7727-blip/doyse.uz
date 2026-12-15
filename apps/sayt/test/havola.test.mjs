// 15.12: qisqa havolalar — doyse.uz/sinov va startapp=sinov bir sahifani ochadi, ulashilgan havola qaytib o'sha sahifaga keladi
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { yol } from '../src/core/router.js';
import { QISQA, botHavola, startYoli, ulashYoli } from '../src/core/havola.js';

for (const n of [...Object.keys(QISQA), '/qonun/:id', '/oyinlar/:id?', '/fanlar/:id/mavzu/:t', '/u/:id', '/duel/:id?', '/seminar/:kod']) yol(n, () => {});
const ayla = y => startYoli(new URL(botHavola(y)).searchParams.get('startapp'));

test('har qisqa manzil ulashiladi va qaytib ochiladi', () => {
  for (const [q, y] of Object.entries(QISQA)) {
    if (!['/sertifikat', '/sertifikat/qonunlar'].includes(y)) assert.equal(ulashYoli(y), q);
    assert.equal(ayla(q), q);
    assert.ok(!q.startsWith('/y'), 'prodda /y* band');
  }
  for (const y of ['/oyinlar/court', '/fanlar/jh/mavzu/m01', '/qonun/jk', '/u/abc1234567']) assert.equal(ayla(y), y);
  assert.equal(ulashYoli('/sertifikat/qonun', new URLSearchParams('id=jk')), '/qonun/jk');
});
test('eski startapp havolalari va noma‘lum qiymatlar', () => {
  assert.equal(startYoli('u_abc1234567'), '/u/abc1234567');
  assert.equal(startYoli('duel_Dabc'), '/duel/Dabc');
  for (const x of ['', null, 'hub_shop', '../x', '//evil.uz']) assert.equal(startYoli(x), null);
});
test('so‘rovli manzil startapp ga sig‘maydi — sayt havolasi; shaxsiy sahifada tugma yo‘q', () => {
  assert.equal(botHavola('/oyin/race?set=jh-m01'), 'https://doyse.uz/oyin/race?set=jh-m01');
  for (const x of ['/', '/sertifikat', '/sertifikat/qonunlar', '/kabinet', '/chat/ai', '/imtihon/sinov', '/mashq/bugun']) assert.equal(ulashYoli(x), null);
});
