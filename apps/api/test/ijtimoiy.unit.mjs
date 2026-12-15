// 12.12 (Z12–Z16): ijtimoiy chat — onlayn holat, lenta, tavsiya, qidiruv, hammaga yozish, bloklash.
// node --import ./test/_cfstub.mjs test/ijtimoiy.unit.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { Store } from '../src/store.mjs';
import { sha } from '../src/util.mjs';
import { PUBLIC_IJ } from '../src/ijtimoiy.mjs';
import { PUBLIC_Y9 } from '../src/y9.mjs';

const D = new DatabaseSync(':memory:');
D.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
D.exec(
  'CREATE TABLE IF NOT EXISTS tg_user (tg INTEGER PRIMARY KEY, r TEXT, lang TEXT, phone TEXT, st TEXT, tmp TEXT, opt TEXT, ts INTEGER, seen INTEGER, blocked INTEGER DEFAULT 0, pk TEXT, gr TEXT, name TEXT)',
);
function stmt(q) {
  const st = D.prepare(q);
  let a = [];
  const o = {
    bind(...x) {
      a = x;
      return o;
    },
    async run() {
      return { meta: { changes: Number(st.run(...a).changes) } };
    },
    async first() {
      return st.get(...a) ?? null;
    },
    async all() {
      return { results: st.all(...a), meta: {} };
    },
  };
  return o;
}
const db = { prepare: stmt, batch: async list => Promise.all(list.map(s => s.all())) };
const mkS = () => new Store(db, {});
const put = (k, v) => D.prepare('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)').run(k, JSON.stringify(v));
const kv = k => JSON.parse(D.prepare('SELECT v FROM kv WHERE k = ?').get(k)?.v ?? 'null');
const DAY = 864e5;
async function user(tg, name, sgr = null) {
  const pk = 'u:' + tg + ':jh',
    tok = 'tok' + String(tg).padEnd(30, 'x');
  D.prepare('INSERT INTO mem (pk, tg, fan, gr, name, ts) VALUES (?, ?, ?, ?, ?, ?)').run(
    pk,
    tg,
    'jh',
    sgr,
    name,
    Date.now(),
  );
  D.prepare("INSERT INTO tg_user (tg, r, lang, st, pk, blocked) VALUES (?, 's', 'uz', 'ok', ?, 0)").run(tg, pk);
  put('sk_' + (await sha(tok)), { tg, pk, gr: sgr || 'MEHMON', sgr, name, exp: Date.now() + DAY });
  return { pk, stok: tok };
}
const ij = (a, b) => PUBLIC_IJ[a](mkS(), b);
const y9 = (a, b) => PUBLIC_Y9[a](mkS(), b);
let pass = 0;
const bad = [];
const ok = (c, m) => (c ? pass++ : bad.push(m));

const A = await user(9301, 'Aliyev Vali', '103'),
  B = await user(9302, 'Boqiyev Sami', '103'),
  C = await user(9303, 'Chori Davron', null);

ok((await ij('ij.ping', { stok: A.stok, d: 'test' })).ok, 'ping');
ok(kv('ij_onl')[A.pk].d === 'test', 'holat yozildi');
ok(kv('ij_lenta')[0].pk === A.pk, 'lenta');
await ij('ij.ping', { stok: B.stok, d: 'yolgon' });
ok(kv('ij_onl')[B.pk].d === 'sayt', 'noma’lum holat — sayt');

const pB = await ij('ij.people', { stok: B.stok });
const a1 = pB.tavsiya.find(x => x.n.includes('Vali') || x.n.includes('Aliyev'));
ok(a1 && a1.sabab.includes('103'), 'guruhdosh tavsiya: ' + JSON.stringify(pB.tavsiya));
ok(
  pB.onlayn.some(x => x.id === a1?.id && x.d === 'Sertifikat testini ishlayapti'),
  'onlayn + holat',
);
ok(
  pB.lenta.some(x => x.id === a1?.id),
  'lentada guruhdosh',
);
ok(!JSON.stringify(pB).includes(A.pk), 'pk oshkor qilinmaydi');

const f = await ij('ij.find', { stok: C.stok, q: 'Aliyev' });
ok(f.list.length === 1, 'qidiruv');
const room = 'f:' + f.list[0]?.id;
const s1 = await y9('y9.say', { stok: C.stok, room, t: 'Salom, birga tayyorlanamizmi?' });
ok(!s1.err, 'hammaga yozish: ' + JSON.stringify(s1).slice(0, 120));
const rA = await y9('y9.rooms', { stok: A.stok });
ok(
  rA.rooms.some(r => r.room.startsWith('f:') && r.last?.t.includes('Salom')),
  'A ro‘yxatida yangi suhbat',
);
const cId = (await ij('ij.find', { stok: A.stok, q: 'Chori' })).list[0]?.id;
ok((await ij('ij.block', { stok: A.stok, id: cId, on: 1 })).on === 1, 'blok');
ok((await y9('y9.say', { stok: C.stok, room, t: 'yana' })).err === 'room', 'bloklangan yozolmaydi');
ok((await ij('ij.find', { stok: A.stok, q: 'Chori' })).list.length === 0, 'bloklangan qidiruvda yo‘q');
await ij('ij.block', { stok: A.stok, id: cId, on: 0 });
ok(!(await y9('y9.say', { stok: C.stok, room, t: 'yana' })).err, 'blokdan chiqdi');
ok((await y9('y9.chat', { stok: C.stok, room: 'f:zzzzzzzzzz' })).err === 'room', 'noma’lum id — yopiq');
ok((await ij('ij.kim', { stok: C.stok, id: f.list[0]?.id })).kim?.n, 'kim (QR)');
await ij('ij.ping', { stok: A.stok, d: 'oyin', h: 0 });
const pB2 = await ij('ij.people', { stok: B.stok });
ok(!pB2.onlayn.some(x => x.id === a1?.id), 'yashirgan onlayn ko‘rinmaydi');

// Y6: guruh (103 — doimiy bo'lmasa ham) va fan chati
const rB = await y9('y9.rooms', { stok: B.stok });
ok(
  rB.rooms.some(r => r.room === 'g') && rB.rooms.some(r => r.room === 'fan' && r.title.includes('fan chati')),
  'Y6 guruh va fan chati: ' + JSON.stringify(rB.rooms.map(r => r.room + ':' + r.title)),
);
const C2 = await user(9304, 'Davron Guruh', '777');
ok(
  (await y9('y9.rooms', { stok: C2.stok })).rooms.some(r => r.room === 'g' && r.title === '777-guruh'),
  'Y6 istalgan guruh',
);
// Y9: o'qildi belgisi
await y9('y9.say', { stok: A.stok, room: 'g', t: 'Guruhga salom' });
let vA = await y9('y9.chat', { stok: A.stok, room: 'g' });
ok(vA.list.at(-1).me === 1 && vA.list.at(-1).o === 0, 'Y9 hali o‘qilmagan');
await y9('y9.chat', { stok: B.stok, room: 'g' });
vA = await y9('y9.chat', { stok: A.stok, room: 'g' });
ok(vA.list.at(-1).o === 1, 'Y9 B o‘qidi: ' + JSON.stringify(vA.list.at(-1)));
// Y10: soatlik jamlama
await new Promise(r => setTimeout(r, 5)); // «o'qildi» vaqti bilan bir millisekundga tushsa, xabar yangi sanalmaydi
await y9('y9.say', { stok: A.stok, room: 'g', t: 'Yana bir xabar' });
ok(kv('y9dg')['y9chat_g_103'] === 1, 'Y10 belgilandi');
const { chatDigest } = await import('../src/y9.mjs');
const kun = new Date().setUTCHours(9, 0, 0, 0); // bugun, Toshkent 14:00 (qattiq sana testni eskirtirardi)
globalThis.__tgSent = [];
const n = await chatDigest(mkS(), kun);
ok(n >= 1, 'Y10 yuborildi: ' + n);
ok(Object.keys(kv('y9dg')).length === 0, 'Y10 tozalandi');

// 17:18: ochiq chat — hamma foydalanuvchilar ro'yxati va guruh raqami bo'yicha qidiruv
const { dayTK } = await import('../src/util.mjs');
for (const [pk, n] of [
  [A.pk, 5],
  [B.pk, 3],
  [C.pk, 1],
])
  D.prepare('INSERT OR REPLACE INTO act (pk, day, n, ok) VALUES (?, ?, ?, 0)').run(pk, dayTK(Date.now()), n);
const all = await ij('ij.all', { stok: C.stok });
ok(all.ok && all.list.length === 2 && all.keyingi === null, 'ij.all hamma: ' + JSON.stringify(all).slice(0, 200));
ok(!JSON.stringify(all).includes(A.pk), 'ij.all pk oshkor qilmaydi');
ok((await ij('ij.find', { stok: C.stok, q: '103' })).list.length === 2, 'guruh raqami bo‘yicha qidiruv');

// Instagram funksiyalari (I1–I8)
ok((await ij('ij.note', { stok: A.stok, m: 'Ertaga sinovga kim tayyor?' })).ok, 'I1 note');
ok((await ij('ij.note', { stok: A.stok, m: 'qarang t.me/xyz' })).err === 'link', 'I1 note havola rad');
const pC = await ij('ij.people', { stok: C.stok });
ok(
  pC.notes.some(x => x.nt === 'Ertaga sinovga kim tayyor?'),
  'I1 notes ro‘yxatda: ' + JSON.stringify(pC.notes),
);
ok((await ij('ij.people', { stok: A.stok })).men.nt === 'Ertaga sinovga kim tayyor?', 'I1 o‘z yozuvi');
const aId = f.list[0]?.id;
let pr = await ij('ij.profil', { stok: C.stok, id: aId });
ok(pr.ok && pr.p.nt && pr.p.kz === 0 && pr.p.akt.n === 5, 'I3 profil: ' + JSON.stringify(pr));
ok(!JSON.stringify(pr).includes(A.pk), 'I3 pk oshkor emas');
ok((await y9('y9.rooms', { stok: C.stok })).rooms.find(r => r.room === room)?.yangi === 1, 'I8 yangi tanish');
ok((await ij('ij.follow', { stok: C.stok, id: aId, on: 1 })).on === 1, 'I4 kuzatish');
await ij('ij.follow', { stok: C.stok, id: aId, on: 1 });
pr = await ij('ij.profil', { stok: C.stok, id: aId });
ok(pr.p.kz === 1 && pr.p.kuz === 1, 'I4 kuzatuvchi 1 (takror sanalmaydi): ' + JSON.stringify(pr.p));
ok(!(await y9('y9.rooms', { stok: C.stok })).rooms.find(r => r.room === room)?.yangi, 'I8 kuzatgach yangi emas');
await ij('ij.follow', { stok: C.stok, id: aId, on: 0 });
ok((await ij('ij.profil', { stok: C.stok, id: aId })).p.kuz === 0, 'I4 kuzatishdan chiqish');
await y9('y9.say', { stok: C.stok, room, t: 'Ko‘rdingizmi?' });
const aRoom = (await y9('y9.rooms', { stok: A.stok })).rooms.find(r => r.room.startsWith('f:'))?.room;
await y9('y9.chat', { stok: A.stok, room: aRoom });
const vC = await y9('y9.chat', { stok: C.stok, room });
ok(vC.seen >= vC.list.at(-1).ts, 'I6 Ko‘rildi vaqti: ' + vC.seen);
ok(!(await y9('y9.react', { stok: C.stok, room, id: vC.list.at(-1).id, e: '😮' })).err, 'I10 yangi emoji');

// I9: rasmli story (soxta R2)
const R2 = new Map();
const mkS2 = () => new Store(db, { VID: { put: async (k, v) => R2.set(k, v) } });
const jpg = 'data:image/jpeg;base64,' + Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]).toString('base64');
const st = await PUBLIC_IJ['ij.story'](mkS2(), { stok: A.stok, img: jpg, t: 'Bugungi konspekt' });
ok(st.ok && st.st.length === 1 && /^\/api\/story\//.test(st.st[0].u), 'I9 story: ' + JSON.stringify(st));
const pS = await ij('ij.people', { stok: C.stok });
ok(
  pS.stories.some(x => x.st[0]?.t === 'Bugungi konspekt'),
  'I9 story ro‘yxatda',
);
for (const U of [B, C, await user(9305, 'Eshmat Toshev')])
  await ij('ij.story.rep', { stok: U.stok, id: aId, u: st.st[0].u });
ok(!(await ij('ij.people', { stok: C.stok })).stories.some(x => x.id === aId), 'I9 3 shikoyat — yashirildi');

if (bad.length) {
  console.log('YIQILDI:\n' + bad.join('\n'));
  process.exit(1);
}
console.log('ijtimoiy chat: ' + pass + ' ta tekshiruv o‘tdi');
