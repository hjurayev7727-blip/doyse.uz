// P5 (16.12): «Bugun takrorlash» kartasi — son va havola; mehmonda va navbat bo'sh bo'lsa karta yo'q
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.addEventListener ??= () => {};
globalThis.document ??= { addEventListener() {}, querySelector: () => null, documentElement: { dataset: {} } };
const { takrorHolat, takrorlashKarta, takrorlashUla, takrorlashYangila } = await import('../src/core/takrorlash.js');
const { S } = await import('../src/core/sessiya.js');

test('N — fan va sertifikat navbati birga, havola — ko‘prog‘iga', () => {
  assert.deepEqual(takrorHolat({ due: 4, sert: 1 }), { n: 5, url: '/mashq/aqlli' });
  assert.deepEqual(takrorHolat({ due: 1, sert: 4 }), { n: 5, url: '/mashq/aqlli?bank=sert' });
  for (const x of [null, undefined, {}, { due: 0, sert: 0 }, { due: 'x' }]) assert.equal(takrorHolat(x).n, 0);
});
test('mehmon va N = 0 — null', () => {
  S.uy = { xk: { due: 3 } };
  S.token = '';
  assert.equal(takrorlashKarta(), null);
  S.token = 't'.repeat(32);
  S.uy = { xk: { due: 0, sert: 0 } };
  assert.equal(takrorlashKarta(), null);
  S.uy = null;
  assert.equal(takrorlashKarta(), null);
  const joy = { replaceChildren() {}, append() {}, appendChild() {} };
  takrorlashUla(joy);
  assert.equal(joy.hidden, true); // bo'sh navbatda joy yashirin
});
test('mashqdan keyin son yangilanadi, ikkinchi navbat saqlanadi', () => {
  S.uy = { xk: { due: 3, sert: 2 } };
  takrorlashYangila({ ok: 1, due: 1, total: 5 });
  assert.equal(takrorHolat(S.uy.xk).n, 3);
  takrorlashYangila({ ok: 1, due: 0 }, true);
  assert.equal(takrorHolat(S.uy.xk).n, 1);
  takrorlashYangila({ err: 'net' });
  assert.equal(takrorHolat(S.uy.xk).n, 1);
});
