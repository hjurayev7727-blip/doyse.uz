// 16.12: ochiq kutubxona va talabalar savoli — egalik, saqlash, nusxa, shikoyat, tasdiq navbati.
// node --import ./test/_cfstub.mjs test/kutubxona.unit.mjs
import assert from 'node:assert/strict';
import { toza } from '../src/kutubxona.mjs';
import { taklifOl, TAKLIF_COIN } from '../src/talabasavol.mjs';
import { savolTekshir } from '../src/jonli-sozlama.mjs';
import { now } from '../src/util.mjs';
import { ishchi } from './_ishchi.mjs';

const { D, so, tok, S } = await ishchi();
const tpl = (tg, id) => S().get('tpl_' + tg + '_' + id);
const U = await tok(700, 'Ustoz Birinchi'),
  V = await tok(701, 'Ustoz Ikkinchi');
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
const t0 = await tpl(700, T.id);
assert.deepEqual(t0.qs[0], { q: 'Savol raqami 1?', o: ['A', 'B', 'C'], c: 1, e: 'JK 97-modda', s: 'JK 97-modda' });
assert.equal(savolTekshir(t0.qs[0]).e, 'JK 97-modda', 'modda o‘yinda ham (izohda) ko‘rinadi');
assert.equal((await so('web.toplam.ol', { token: U, id: T.id })).t.qs.length, 3, 'studiya to‘plamida ko‘rinadi');
assert.equal((await so('web.savol.saqla', { token: U, id: T.id, items: [q(9, { q: 'x'.repeat(241) })] })).err, 'uzun');
// qo'shish: takror tushmaydi, begonaga yozilmaydi, parallel qo'shishda yo'qolmaydi, 40 dan oshmaydi
assert.equal((await so('web.savol.saqla', { token: U, id: T.id, items: [q(3), q(4)] })).n, 4);
assert.equal((await so('web.savol.saqla', { token: V, id: T.id, items: [q(5)] })).err, 'own');
await Promise.all([5, 6, 7].map(i => so('web.savol.saqla', { token: U, id: T.id, items: [q(i)] })));
assert.equal((await tpl(700, T.id)).qs.length, 7);
assert.equal(
  (await so('web.savol.saqla', { token: U, id: T.id, items: Array.from({ length: 34 }, (_, i) => q(100 + i)) })).err,
  'tola',
);
// parallel yangi to'plamlar
await Promise.all([1, 2, 3].map(i => so('web.savol.saqla', { token: U, title: 'Parallel ' + i, items: uch })));
assert.equal((await so('web.toplam.list', { token: U })).list.length, 4);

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
assert.deepEqual((await tpl(701, N.id)).qs, (await tpl(700, T.id)).qs);
assert.equal((await royxat())[0].nus, 1);
// shikoyat: bir kishi — bitta
assert.equal((await so('web.kut.shikoyat', { id: T.id, why: 'Xato' })).err, 'auth');
for (let i = 0; i < 3; i++) await so('web.kut.shikoyat', { token: V, id: T.id, why: 'Javobi xato' });
assert.equal((await S().get('ugrep_' + T.id)).n, 1);
// admin yopgani ko'rinmaydi; egasi yopsa ham
const A = (await import('../src/sayt4.mjs')).ADMIN_SAYT4;
assert.equal((await A['ug.cat'](S())).list.find(x => x.id === T.id).rep.n, 1, 'admin shikoyatni ko‘radi');
assert.ok((await A['ug.hide'](S(), { id: T.id })).ok);
assert.equal((await royxat()).length, 0);
assert.equal((await so('web.kut.och', { token: U, id: T.id, och: 1 })).err, 'yopiq');
await S().set('tpl_700_' + T.id, { ...(await tpl(700, T.id)), ts: now() + 5000 });
assert.ok((await so('web.kut.och', { token: U, id: T.id, och: 1 })).ok, 'tahrirdan keyin ochiladi');
assert.equal((await royxat())[0].nus, 1, 'nusxa soni saqlanadi');
await so('web.kut.och', { token: U, id: T.id, och: 0 });
assert.equal((await royxat()).length, 0);

// --- talabalar savoli (P7)
const kz = (i, d = {}) => ({
  kz: `Kazus ${i}: Karimov qo‘shnisining telefonini yashirincha oldi.`,
  q: 'Qilmishni kvalifikatsiya qiling.',
  j: 'O‘g‘rilik ' + i,
  s: '',
  ...d,
});
assert.equal(taklifOl(kz(1, { kz: '' })).err, 'items', 'kazussiz');
assert.equal(taklifOl(kz(1, { j: '' })).err, 'items');
assert.equal(taklifOl(kz(1, { x: ['o‘g‘rilik 1'] })).err, 'items', 'bir xil variant');
assert.equal(taklifOl(kz(1, { kz: 'a'.repeat(230) })).err, 'uzun');
assert.ok(taklifOl(kz(1)).v, 'modda ixtiyoriy');
const { kod } = await so('web.tsavol.yarat', { token: U, nom: 'Talabalar to‘plami' });
const TL = await Promise.all(Array.from({ length: 30 }, (_, i) => tok(800 + i, 'Talaba ' + i)));
const yubor = (token, x, k = kod) => so('web.tsavol.yubor', { token, kod: k, x });
assert.equal((await yubor('', kz(1))).err, 'auth');
assert.equal((await yubor(TL[0], kz(1), 'YOQ999')).err, 'kod');
const R = await Promise.all(TL.map((t, i) => yubor(t, kz(i))));
assert.ok(
  R.every(r => r.ok),
  JSON.stringify(R.find(r => !r.ok)),
);
assert.equal((await yubor(TL[0], kz(0))).err, 'bor');
for (let i = 0; i < 8; i++) assert.ok((await yubor(TL[0], kz(200 + i))).ok);
assert.equal((await yubor(TL[0], kz(300))).err, 'limit');
assert.equal((await so('web.tsavol.bir', { token: V, kod })).err, 'own');
let Q = await so('web.tsavol.bir', { token: U, kod });
assert.ok(Q.list.length === 38 && Q.tp === '' && Q.list.every(x => !('tg' in x)));
const tl = i => Q.list.find(x => x.by === 'Talaba ' + i && !/Kazus 20\d/.test(x.kz));
const hal = (x, d = {}) => so('web.tsavol.hal', { token: U, kod, id: x.id, ha: 1, ...d });
assert.equal((await hal(tl(1), { token: V })).err, 'own');
// tasdiq: to'plamga tushadi, muallif — talaba; og'zaki savol bo'ladi; talabaga coin — bir marta
const pk = 'u:801:jh';
D.prepare('INSERT INTO mem (pk, tg, fan, gr, name, ts) VALUES (?, 801, ?, NULL, ?, 1)').run(pk, 'jh', 'Talaba 1');
const bonus = async () => (await S().get('w3t_801'))?.eb; // ochilishdagi xush kelibsiz coini alohida
assert.ok((await hal(tl(1))).tp);
const bir = (await tpl(700, (Q = await so('web.tsavol.bir', { token: U, kod })).tp)).qs[0];
assert.ok(bir.tur === 'og' && bir.mu === 'Talaba 1' && bir.e === 'O‘g‘rilik 1' && bir.q.startsWith('Kazus 1:'));
assert.equal(await bonus(), TAKLIF_COIN);
assert.equal((await hal(tl(1))).err, 'id', 'ikki marta tasdiqlanmaydi');
const k3 = (await so('web.tsavol.yarat', { token: V, nom: 'Boshqa ustoz' })).kod;
await yubor(TL[1], kz(1), k3);
const b3 = (await so('web.tsavol.bir', { token: V, kod: k3 })).list[0];
assert.ok((await so('web.tsavol.hal', { token: V, kod: k3, id: b3.id, ha: 1 })).ok);
assert.equal(await bonus(), TAKLIF_COIN, 'shu savol boshqa kodda tasdiqlansa ham coin qayta berilmaydi');
// fan profili yo'q talaba ham coin oladi
assert.ok((await hal(tl(10))).ok);
assert.equal((await S().get('w3t_810')).eb, TAKLIF_COIN);
// rad; tuzatib tasdiqlash — noto'g'ri variantlar bilan test bo'ladi
assert.ok((await hal(tl(2), { ha: 0 })).ok);
assert.equal((await hal(tl(3), { x: kz(3, { j: '' }) })).err, 'items');
assert.ok(
  (await hal(tl(3), { x: kz(3, { j: 'Talonchilik', s: 'JK 166-modda', x: ['Bosqinchilik', 'Firibgarlik'] }) })).ok,
);
await Promise.all([4, 5, 6, 7, 8].map(i => hal(tl(i))));
const tq = (await tpl(700, Q.tp)).qs;
assert.equal(tq.length, 8, 'parallel tasdiqda yo‘qolmaydi, rad etilgani tushmaydi');
const ts = tq.find(x => x.mu === 'Talaba 3');
assert.ok(ts.o.length === 3 && ts.o[ts.c] === 'Talonchilik' && ts.e === 'JK 166-modda');
const m1 = await so('web.tsavol.och', { token: TL[1], kod });
assert.deepEqual(m1.men, [{ q: bir.q, st: 'ok', coin: TAKLIF_COIN }]);
assert.ok(m1.by === 'Ustoz Birinchi' && !JSON.stringify(m1).includes('700'));
// to'plam to'lgan: taklif yo'qolmaydi, navbatga qaytadi
const T2 = await tpl(700, Q.tp);
await S().set('tpl_700_' + Q.tp, {
  ...T2,
  qs: Array.from({ length: 40 }, (_, i) => ({ ...T2.qs[0], q: 'To‘la ' + i })),
});
assert.equal((await hal(tl(9))).err, 'tola');
assert.equal((await so('web.tsavol.bir', { token: U, kod })).list.find(x => x.id === tl(9).id).st, 'kut');
await so('web.tsavol.yop', { token: U, kod, yop: 1 });
assert.equal((await yubor(TL[5], kz(400))).err, 'yopiq');
assert.deepEqual((await so('web.tsavol.royxat', { token: U })).list, [
  { kod, nom: 'Talabalar to‘plami', yop: 1, n: 38, kut: 29 },
]);
console.log('kutubxona.unit: hammasi joyida');
process.exit(0);
