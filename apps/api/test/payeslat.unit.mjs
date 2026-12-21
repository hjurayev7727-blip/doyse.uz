// 21.12 (Sultan karta «Ha, 30 daqiqadan keyin 1 marta»): Payme to'lovini boshlab tashlab ketganlarga bot eslatmasi.
// node --import ./test/_cfstub.mjs test/payeslat.unit.mjs
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { Store } from '../src/store.mjs';
import { payEslat, PAY_ESL_KECH } from '../src/grow.mjs';

const D = new DatabaseSync(':memory:');
D.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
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
const db = { prepare: stmt };
let yuborildi = [];
const OUTBOX = {
  idFromName: () => 'main',
  get: () => ({ fetch: async (_u, o) => yuborildi.push(...JSON.parse(o.body).items) }),
};
const env = { BOT_TOKEN: 'x', OUTBOX, PAYME_MERCHANT_ID: 'mid' };
const kut = () => new Promise(r => setTimeout(r, 400));
let n = 0;
const ok = (c, m) => {
  assert.ok(c, m);
  n++;
};

// soat 12:00 Toshkent
const T0 = Date.UTC(2026, 11, 21, 7, 0);
const asl = Date.now;
Date.now = () => T0;
D.prepare("INSERT INTO kv (k, v) VALUES ('plan', ?)").run(JSON.stringify({ payme: 1 }));
for (const [tg, pk] of [
  [101, 'u:101:jh'],
  [102, 'u:102:jh'],
  [103, 'u:103:jh'],
]) {
  D.prepare("INSERT INTO tg_user (tg, r, lang, st, ts, blocked) VALUES (?, 's', 'uz', 'ok', 0, 0)").run(tg);
  D.prepare("INSERT INTO mem (pk, tg, fan, name) VALUES (?, ?, 'jh', 'Ali Valiyev')").run(pk, tg);
}
const pay = (id, pk, ts, status = 'new') =>
  D.prepare(
    "INSERT INTO pay (id, pk, gr, method, amount, days, status, ts) VALUES (?, ?, 'MEHMON', 'payme', 14900, 30, ?, ?)",
  ).run(id, pk, status, ts);
pay('A1', 'u:101:jh', T0 - PAY_ESL_KECH - 60e3); // 31 daqiqa oldin — eslatma
pay('A2', 'u:102:jh', T0 - 10 * 60e3); // 10 daqiqa — hali erta
pay('A3', 'u:103:jh', T0 - 2 * 3600e3); // 2 soat oldin, lekin keyin to'lagan
pay('A4', 'u:103:jh', T0 - 3600e3, 'paid');
pay('A5', 'u:101:jh', T0 - 26 * 3600e3); // 26 soat — eski

const r = await payEslat(new Store(db, env));
await kut();
ok(r.sent === 1 && yuborildi.length === 1, 'faqat 30 daqiqadan o‘tgan, to‘lanmagan buyurtma ' + JSON.stringify(r));
const m = yuborildi[0];
ok(m.p.chat_id === 101 && m.p.text.includes('14 900'), 'xabar: kimga va summa');
const url = m.p.reply_markup.inline_keyboard[0][0].url;
ok(
  url.startsWith('https://checkout.paycom.uz/') && atob(url.slice(27)).includes('ac.order_id=A1'),
  'tugma — o‘sha buyurtmaning Payme sahifasi',
);

yuborildi = [];
const r2 = await payEslat(new Store(db, env));
await kut();
ok(r2.sent === 0 && !yuborildi.length, 'bir marta: qayta yuborilmaydi');

Date.now = () => T0 + 30 * 60e3; // A2 endi 40 daqiqalik
const r3 = await payEslat(new Store(db, env));
await kut();
ok(r3.sent === 1 && yuborildi[0]?.p.chat_id === 102, 'keyingi yarim soatda — navbatdagi');

yuborildi = [];
pay('A6', 'u:101:jh', T0 - 3600e3); // o'sha kuni ikkinchi tashlab ketilgan buyurtma
Date.now = () => T0 + 60 * 60e3;
const r4 = await payEslat(new Store(db, env));
ok(r4.sent === 0, 'bir kishiga kuniga bittadan ko‘p emas');

Date.now = () => Date.UTC(2026, 11, 21, 18, 0); // 23:00 Toshkent
const r5 = await payEslat(new Store(db, env));
ok(r5.skip === 'quiet', 'tunda (22–08) yuborilmaydi');

D.prepare("UPDATE kv SET v = ? WHERE k = 'plan'").run(JSON.stringify({ payme: 0 }));
Date.now = () => T0 + 26 * 3600e3;
pay('A7', 'u:102:jh', T0 + 25 * 3600e3);
const r6 = await payEslat(new Store(db, env));
ok(r6.sent === 0, 'Payme o‘chirilgan bo‘lsa — eslatma yo‘q');

Date.now = asl;
console.log('payeslat: ' + n + ' ta tekshiruv o‘tdi');
