// 16.12: QR'dan faqat Doyse kodi olinadi; begona havola null qaytaradi (hech qachon ochilmaydi)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import jsqr from 'jsqr';
import { encode } from 'uqr';
import { qrKod } from '../src/core/qr.js';

const J = { tur: 'jonli', kod: '123456' };
const M = { tur: 'seminar', kod: 'AB12C' };
test('Doyse kodlari', () => {
  for (const x of ['123456', ' 123456\n', 'https://doyse.uz/jonli/123456', 'https://www.doyse.uz/live/123456/', 'https://mini.doyse.uz/jonli/123456?x=1', 'https://doyse.uz/kod?k=123456', 'https://doyse.uz/kod?c=123456', 'https://t.me/doyse_uz_bot?startapp=jonli__123456', 'https://t.me/doyse_uz_bot/app?startapp=jonli__123456']) assert.deepEqual(qrKod(x), J, x);
  for (const x of ['ab12c', 'https://doyse.uz/seminar/AB12C', 'https://doyse.uz/r/ab12c', 'https://doyse.uz/talaba?room=AB12C', 'https://t.me/doyse_uz_bot?startapp=r_AB12C']) assert.deepEqual(qrKod(x), M, x);
});
test('begona havola va kodsiz matn', () => {
  for (const x of ['', null, 'salom dunyo', '12345678', 'ABCDEF', 'https://evil.uz/jonli/123456', 'https://doyse.uz.evil.com/jonli/123456', 'https://doyse.uz@evil.com/jonli/123456', 'https://evildoyse.uz/jonli/123456', 'https://evil.com/?u=https://doyse.uz/jonli/123456', 'javascript:alert(1)//doyse.uz/jonli/123456', 'https://t.me/begona_bot?startapp=r_AB12C', 'https://t.me/doyse_uz_bot?startapp=ref_abcde', 'https://doyse.uz/chat/f:abc', 'https://doyse.uz/kod?k=//evil', 'https://doyse.uz/jonli/yangi', 'WIFI:S:uy;;']) assert.equal(qrKod(x), null, String(x));
});
test('doskadagi haqiqiy QR jsqr bilan o‘qiladi', () => {
  const { data, size } = encode('https://doyse.uz/jonli/123456', { border: 2 });
  const K = 6;
  const W = size * K;
  const px = new Uint8ClampedArray(W * W * 4).fill(255);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) if (data[(y / K) | 0][(x / K) | 0]) px.fill(0, (y * W + x) * 4, (y * W + x) * 4 + 3);
  assert.deepEqual(qrKod(jsqr(px, W, W)?.data), J);
});
