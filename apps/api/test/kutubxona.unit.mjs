// 16.12: ochiq kutubxona va talabalar savoli — egalik, saqlash, nusxa, shikoyat, tasdiq navbati.
// node --import ./test/_cfstub.mjs test/kutubxona.unit.mjs
import assert from 'node:assert/strict';
import { toza } from '../src/kutubxona.mjs';
import { savolOl } from '../src/talabasavol.mjs';
import { ishchi } from './_ishchi.mjs';

const { so, tok, S } = await ishchi();
const U = await tok(700, 'Ustoz Birinchi'),
  V = await tok(701, 'Ustoz Ikkinchi');
await S().set('ust_700', { holat: 'ok' });
const q = (i, d = {}) => ({ q: `Savol raqami ${i}?`, o: ['A', 'B', 'C'], c: 1, e: '', s: 'JK 97-modda', ...d });
const uch = [q(1), q(2), q(3)];

assert.equal(toza('a‮b​  c\u0000d', 20), 'ab c d');
// saqlash: moddasiz savol o'tmaydi, kirmagan odam saqlay olmaydi
assert.equal((await so('web.savol.saqla', { title: 'To‘plam', items: uch })).err, 'auth');
assert.equal(
  (await so('web.savol.saqla', { token: U, title: 'To‘plam', items: [q(1), q(2), q(3, { s: '' })] })).err,
  'modda',
);
const T = await so('web.savol.saqla', { token: U, title: 'Odam o‘ldirish', items: uch });
assert.ok(T.ok && T.n === 3, JSON.stringify(T));
assert.equal((await so('ug.get', { id: T.id })).items[0].s, 'JK 97-modda');
// qo'shish: takror tushmaydi, begonaga yozilmaydi, parallel qo'shishda yo'qolmaydi, 40 dan oshmaydi
assert.equal((await so('web.savol.saqla', { token: U, id: T.id, items: [q(3), q(4)] })).n, 4);
assert.equal((await so('web.savol.saqla', { token: V, id: T.id, items: [q(5)] })).err, 'own');
await Promise.all([5, 6, 7].map(i => so('web.savol.saqla', { token: U, id: T.id, items: [q(i)] })));
assert.equal((await S().get('ug_' + T.id)).items.length, 7);
assert.equal(
  (await so('web.savol.saqla', { token: U, id: T.id, items: Array.from({ length: 34 }, (_, i) => q(100 + i)) })).err,
  'tola',
);
// parallel yangi to'plamlar ro'yxatdan tushib qolmaydi
await Promise.all([1, 2, 3].map(i => so('web.savol.saqla', { token: U, title: 'Parallel ' + i, items: uch })));
assert.equal((await S().get('ugl_700')).length, 4);

// kutubxona: ochilmagani ko'rinmaydi; faqat egasi ochadi/yopadi
const royxat = async (b = {}) => (await so('web.kut.list', b)).list;
assert.equal((await royxat()).length, 0);
assert.equal((await so('web.kut.bir', { id: T.id })).err, 'id');
assert.equal((await so('web.kut.nusxa', { token: V, id: T.id })).err, 'id');
assert.equal((await so('web.kut.och', { token: V, id: T.id, och: 1 })).err, 'own');
assert.ok((await so('web.kut.och', { token: U, id: T.id, och: 1 })).ok);
assert.deepEqual(await royxat(), [{ id: T.id, title: 'Odam o‘ldirish', by: 'Ustoz Birinchi', n: 7, nus: 0, men: 0 }]);
assert.equal((await royxat({ q: 'ODAM oldirish birinchi' })).length, 1, 'tutuq belgisisiz ham topiladi');
assert.equal((await royxat({ q: 'fuqarolik' })).length, 0);
assert.ok(!JSON.stringify(await so('web.kut.bir', { id: T.id })).includes('700'), 'Telegram ID chiqmaydi');
assert.equal((await so('web.kut.meniki', { token: U })).list.filter(x => x.och).length, 1);
// nusxa: o'ziniki bo'ladi, aslini o'zgartirmaydi; bepul chegarasi saqlanadi
const N = await so('web.kut.nusxa', { token: V, id: T.id });
assert.ok(N.ok && N.id !== T.id);
const ng = await S().get('ug_' + N.id);
assert.ok(ng.tg === 701 && ng.by === 'Ustoz Ikkinchi' && ng.items.length === 7);
assert.deepEqual([(await royxat())[0].nus, (await so('web.kut.nusxa', { token: V, id: T.id })).prem], [1, 1]);
// shikoyat: bir kishi — bitta
assert.equal((await so('web.kut.shikoyat', { id: T.id, why: 'Xato' })).err, 'auth');
for (let i = 0; i < 3; i++) await so('web.kut.shikoyat', { token: V, id: T.id, why: 'Javobi xato' });
assert.equal((await S().get('ugrep_' + T.id)).n, 1);
// admin yopgani ko'rinmaydi; egasi yopsa ham
const g = await S().get('ug_' + T.id);
await S().set('ug_' + T.id, { ...g, st: 'no' });
assert.equal((await royxat()).length, 0);
assert.equal((await so('web.kut.och', { token: U, id: T.id, och: 1 })).err, 'yopiq');
await S().set('ug_' + T.id, g);
await so('web.kut.och', { token: U, id: T.id, och: 0 });
assert.equal((await royxat()).length, 0);

// --- talabalar savoli
assert.equal(savolOl({ q: 'Savol matni?', o: ['A', 'a'], c: 0 }), null, 'bir xil variant');
assert.equal(savolOl({ q: 'Savol matni?', o: ['A', ''], c: 0 }), null);
assert.equal(savolOl({ q: 'Savol matni?', o: ['A', 'B'], c: 2 }), null);
const { kod } = await so('web.tsavol.yarat', { token: U, nom: 'Talabalar to‘plami' });
const TL = await Promise.all(Array.from({ length: 30 }, (_, i) => tok(800 + i, 'Talaba ' + i)));
assert.equal((await so('web.tsavol.yubor', { kod, x: q(1) })).err, 'auth');
assert.equal((await so('web.tsavol.yubor', { token: TL[0], kod: 'YOQ999', x: q(1) })).err, 'kod');
const R = await Promise.all(TL.map((t, i) => so('web.tsavol.yubor', { token: t, kod, x: q(i) })));
assert.ok(
  R.every(r => r.ok),
  JSON.stringify(R.find(r => !r.ok)),
);
assert.equal((await so('web.tsavol.yubor', { token: TL[0], kod, x: q(0) })).err, 'bor');
for (let i = 0; i < 8; i++) assert.ok((await so('web.tsavol.yubor', { token: TL[0], kod, x: q(200 + i) })).ok);
assert.equal((await so('web.tsavol.yubor', { token: TL[0], kod, x: q(300) })).err, 'limit');
assert.equal((await so('web.tsavol.bir', { token: V, kod })).err, 'own');
let Q = await so('web.tsavol.bir', { token: U, kod });
assert.ok(Q.list.length === 38 && Q.ug === '' && Q.list.every(x => !('tg' in x)));
const hal = (x, d = {}) => so('web.tsavol.hal', { token: U, kod, id: x.id, ha: 1, ...d });
assert.equal((await so('web.tsavol.hal', { token: V, kod, id: Q.list[0].id, ha: 1 })).err, 'own');
assert.equal((await hal(Q.list[0])).qoldi, 2);
assert.equal((await hal(Q.list[0])).err, 'id', 'ikki marta tasdiqlanmaydi');
assert.ok((await hal(Q.list[1], { ha: 0 })).ok);
assert.equal((await hal(Q.list[2], { x: { q: 'Ustoz tuzatgan savol?', o: ['Ha', 'Yo‘q'], c: 0 } })).qoldi, 1);
await Promise.all(Q.list.slice(3, 8).map(x => hal(x)));
Q = await so('web.tsavol.bir', { token: U, kod });
const tg = await S().get('ug_' + Q.ug);
assert.equal(tg.items.length, 7, 'tasdiqlangan 7 ta savol, takrorsiz');
assert.ok(tg.items.some(x => x.q === 'Ustoz tuzatgan savol?') && tg.title === 'Talabalar to‘plami');
const m1 = await so('web.tsavol.och', { token: TL[0], kod });
assert.ok(m1.men.length === 9 && m1.by === 'Ustoz Birinchi' && !JSON.stringify(m1).includes('700'));
// bepul ustozning to'plam chegarasi to'lgan: savol yo'qolmaydi, navbatga qaytadi
const k2 = (await so('web.tsavol.yarat', { token: V, nom: 'Ikkinchi' })).kod;
for (let i = 0; i < 3; i++) await so('web.tsavol.yubor', { token: TL[i], kod: k2, x: q(i) });
const Q2 = (await so('web.tsavol.bir', { token: V, kod: k2 })).list;
for (const x of Q2.slice(0, 2)) await so('web.tsavol.hal', { token: V, kod: k2, id: x.id, ha: 1 });
assert.equal((await so('web.tsavol.hal', { token: V, kod: k2, id: Q2[2].id, ha: 1 })).err, 'limit');
assert.equal((await so('web.tsavol.bir', { token: V, kod: k2 })).list[2].st, 'kut');
await so('web.tsavol.yop', { token: U, kod, yop: 1 });
assert.equal((await so('web.tsavol.yubor', { token: TL[5], kod, x: q(400) })).err, 'yopiq');
assert.deepEqual((await so('web.tsavol.royxat', { token: U })).list, [
  { kod, nom: 'Talabalar to‘plami', yop: 1, n: 38, kut: 30 },
]);
console.log('kutubxona.unit: hammasi joyida');
process.exit(0);
