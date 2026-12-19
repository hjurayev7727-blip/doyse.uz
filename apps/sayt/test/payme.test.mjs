import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paymeShuYerga } from '../src/core/payme.js';

const q = 'm=abc;ac.order_id=X1;a=1490000;c=https://doyse.uz/kabinet/tolovlar?paid=X1';
const url = 'https://checkout.paycom.uz/' + btoa(q);

test('Payme: mini ilovada qaytish mini.doyse.uz ga', () => {
  const r = paymeShuYerga(url, 'https://mini.doyse.uz');
  assert.equal(atob(r.slice(27)), q.replace('https://doyse.uz', 'https://mini.doyse.uz'));
});
test('Payme: o‘sha domen yoki begona domen — o‘zgarmaydi', () => {
  assert.equal(atob(paymeShuYerga(url, 'https://doyse.uz').slice(27)), q);
  assert.equal(paymeShuYerga(url, 'https://evil.com'), url);
  assert.equal(paymeShuYerga('https://my.click.uz/x', 'https://mini.doyse.uz'), 'https://my.click.uz/x');
});
test('Payme: Telegram qaytish havolasi (t.me) tegilmaydi', () => {
  const u = 'https://checkout.paycom.uz/' + btoa('m=a;ac.order_id=1;a=1;c=https://t.me/doyse_uz_bot?startapp=paid_1');
  assert.equal(paymeShuYerga(u, 'https://mini.doyse.uz'), u);
});
