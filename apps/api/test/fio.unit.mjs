// fio.mjs — qo'shilishda ism-familiya bir marta (node:sqlite bilan haqiqiy SQL): node test/fio.unit.mjs
import { DatabaseSync } from 'node:sqlite';
import { fioNeed, fioSet, fioDone, fioUsed, fioReg, nameOfTg } from '../src/fio.mjs';
const D = new DatabaseSync(':memory:');
D.exec(`CREATE TABLE kv (k TEXT PRIMARY KEY, v TEXT NOT NULL); CREATE TABLE tg_user (tg INTEGER PRIMARY KEY, name TEXT); CREATE TABLE pay (pk TEXT, name TEXT);
  CREATE TABLE mem (pk TEXT PRIMARY KEY, tg INTEGER, fan TEXT NOT NULL, gr TEXT, name TEXT NOT NULL, team TEXT, nch INTEGER NOT NULL DEFAULT 0, ts INTEGER)`);
const tick = () => new Promise(r => setTimeout(r, 0));
function prepare(q) {
  const st = D.prepare(q);
  let a = [];
  const o = {
    bind(...x) {
      a = x;
      return o;
    },
    async run() {
      await tick();
      return { meta: { changes: Number(st.run(...a).changes) } };
    },
    async first() {
      await tick();
      return st.get(...a) ?? null;
    },
    async all() {
      await tick();
      return { results: st.all(...a) };
    },
  };
  return o;
}
const S = { db: { prepare }, cache: new Map() };
S.get = async k => {
  if (!S.cache.has(k)) S.cache.set(k, (await prepare('SELECT v FROM kv WHERE k = ?').bind(k).first())?.v);
  const v = S.cache.get(k);
  return v === undefined ? null : JSON.parse(v);
};
let pass = 0;
const bad = [];
const ok = (c, m) => (c ? pass++ : bad.push(m));
D.exec(
  "INSERT INTO tg_user VALUES (9142, 'Ali Pro'); INSERT INTO mem (pk, tg, fan, name) VALUES ('q1', 9142, 'jh', 'Ali Pro'), ('q2', 9142, 'dhn', 'Ali Pro'); INSERT INTO pay VALUES ('q1', 'Ali Pro')",
);
ok((await fioNeed(S, 9142, '', 'Ali Pro')).err === 'fio', "ism berilmasa — so'raladi");
ok((await fioNeed(S, 9142, 'Ali', 'Ali Pro')).err === 'name', "bitta so'z — rad");
ok((await fioNeed(S, 9142, 'karimov ali', 'Ali Pro')).name === 'Karimov Ali', "to'liq ism yoziladi");
ok(
  D.prepare("SELECT COUNT(*) n FROM mem WHERE tg = 9142 AND name = 'Karimov Ali' AND nch = 1").get().n === 2 &&
    D.prepare('SELECT name FROM tg_user').get().name === 'Karimov Ali' &&
    D.prepare('SELECT name FROM pay').get().name === 'Karimov Ali',
  "hamma fan profili, tg_user va to'lov — yangi ism",
);
ok((await fioNeed(S, 9142, '', 'x')) === null && (await fioDone(S, 9142)), "ikkinchi qo'shilishda so'ralmaydi");
ok(
  (await nameOfTg(S, 9143, 'Tg Ism')) === 'Tg Ism' && (await nameOfTg(S, 9142, 'eski')) === 'Karimov Ali',
  'jurnal ismi: tasdiqlangan ism ustun',
);
const [a, b] = await Promise.all([fioSet(S, 9144, 'Bir Ism'), fioSet(S, 9144, 'Ikki Ism')]);
ok(a !== b, 'bir vaqtda ikki yozuv — faqat bittasi');
D.exec("INSERT INTO mem (pk, tg, fan, name, nch) VALUES ('q5', 9145, 'jh', 'Eski Tuzatilgan', 1)");
ok(
  (await fioNeed(S, 9145, '', 'x')) === null && (await fioUsed(S, 9145)),
  'eski «bir marta tuzatish» (nch) — tasdiqlangan hisoblanadi',
);
// Mini App ro'yxatida o'zi yozgan ism: qo'shilishda so'ralmaydi, lekin bir martalik tuzatish qoladi
await fioReg(S, 9146, 'Reg Ism');
ok((await fioDone(S, 9146)) && !(await fioUsed(S, 9146)), "ro'yxat ismi: so'ralmaydi, tuzatish ochiq");
ok(
  (await fioSet(S, 9146, 'Tuzatilgan Ism')) &&
    !(await fioSet(S, 9146, 'Yana Ism')) &&
    (await fioUsed(S, 9146)) &&
    (await S.get('fio_9146')).name === 'Tuzatilgan Ism',
  'tuzatish — faqat bir marta',
);
await fioReg(S, 9146, 'Qayta Royxat');
ok((await S.get('fio_9146')).name === 'Tuzatilgan Ism', "qayta ro'yxat tasdiqlangan ismni almashtirmaydi");
console.log(`fio: ${pass} o'tdi, ${bad.length} yiqildi`);
for (const x of bad) console.log('  ✗', x);
process.exit(bad.length ? 1 : 0);
