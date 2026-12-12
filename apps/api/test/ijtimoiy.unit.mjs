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

if (bad.length) {
  console.log('YIQILDI:\n' + bad.join('\n'));
  process.exit(1);
}
console.log('ijtimoiy chat: ' + pass + ' ta tekshiruv o‘tdi');
