// Doyse → A+ Premium ko'prigi (src/apsync.mjs): imzo, holat (Premium/VIP/sinov), xatoda navbat, :30 cron qayta yuborishi,
// to'lov/qaytarish/admin yo'llari chaqiradi, sozlama yo'q — jim, backfill. node --import ./test/_cfstub.mjs test/apsync.unit.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { Store } from '../src/store.mjs';
import { apSync, apSyncPk, apsyncRetry, apState, ADMIN_APSYNC, APQ } from '../src/apsync.mjs';
import { grantDays, orderPaid } from '../src/premium.mjs';
import { hmacHex } from '../src/util.mjs';

const D = new DatabaseSync(':memory:');
D.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
for (const m of ['migrate_v10.sql', 'migrate_v31.sql', 'migrate_v35_audit.sql'])
  try {
    D.exec(readFileSync(new URL('../' + m, import.meta.url), 'utf8'));
  } catch {}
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
const db = {
  prepare: stmt,
  batch: async list => {
    const r = [];
    for (const s of list) r.push(await s.run());
    return r;
  },
};
const SEC = 'lokal-sinov-kaliti-0123456789abcdef0123',
  URL0 = 'https://aplus.test';
const jobs = [];
const S = (env = { APLUS_SSO_SECRET: SEC, APLUS_URL: URL0 }) => new Store(db, env, { waitUntil: p => jobs.push(p) });
const settle = async () => {
  while (jobs.length) await jobs.shift();
};

// soxta A+: so'rovlarni yozib oladi; down = true — tarmoq xatosi
const got = [];
let down = false;
globalThis.fetch = async (url, init) => {
  if (down) throw new Error('net');
  got.push({ url, h: init.headers, body: JSON.parse(init.body), raw: init.body });
  return new Response(JSON.stringify({ ok: 1 }), { status: 200 });
};

let pass = 0;
const bad = [];
const ok = (c, m) => (c ? pass++ : bad.push(m));
const DAY = 864e5,
  T = Date.now();
D.prepare('INSERT INTO mem (pk, tg, fan, gr, name, ts) VALUES (?, ?, ?, ?, ?, ?)').run(
  'u:501:jh',
  501,
  'jh',
  null,
  'Ali V.',
  T,
);
D.prepare('INSERT INTO mem (pk, tg, fan, gr, name, ts) VALUES (?, ?, ?, ?, ?, ?)').run(
  'u:502:jh',
  502,
  'jh',
  null,
  'Vali A.',
  T,
);

// 1) sozlama yo'q (sinov muhiti) — hech narsa yuborilmaydi, navbat yo'q
await grantDays(S({}), 'u:501:jh', 5, 'admin');
await settle();
ok(got.length === 0 && !D.prepare("SELECT 1 FROM kv WHERE k LIKE 'apq_%'").get(), 'sozlamasiz — jim');
ok((await apSync(S({ APLUS_URL: URL0, APLUS_SSO_SECRET: 'qisqa' }), 501)) === null, 'qisqa sir — jim');
ok(
  (await apSync(S({ APLUS_URL: URL0, APLUS_SSO_SECRET: SEC, APLUS_RO: '1' }), 501)) === null && got.length === 0,
  'APLUS_RO=1 — A+ ga yozilmaydi',
);

// 2) admin kun qo'shdi → holat yuboriladi, imzo to'g'ri
await grantDays(S(), 'u:501:jh', 5, 'admin');
await settle();
const g = got.at(-1);
ok(
  g?.url === URL0 + '/api/doyse' &&
    g.body.a === 'premium.sync' &&
    g.body.tg === 501 &&
    g.body.kind === 'premium' &&
    g.body.src === 'doyse' &&
    g.body.cut === false,
  'grantDays → premium.sync',
);
ok(g.body.until > T + 9 * DAY, 'muddat — jami holat (5 + 5 kun)');
ok(
  g.h['x-ap-sig'] === (await hmacHex(SEC, g.h['x-ap-ts'] + '.' + g.raw)) &&
    !g.raw.includes(SEC) &&
    !g.h['x-doyse-secret'],
  'HMAC imzo, sir yuborilmaydi',
);

// 3) ayirish (manfiy kun) — cut
await grantDays(S(), 'u:501:jh', -3, 'admin');
await settle();
ok(got.at(-1).body.cut === true && got.at(-1).body.until < g.body.until, 'ayirish — cut, qisqa muddat');

// 4) to'lov (orderPaid) → ref = buyurtma id
D.prepare(
  "INSERT INTO pay (id, pk, gr, name, method, amount, days, status, ts) VALUES ('Px1', 'u:502:jh', '', 'Vali', 'payme', 19990, 30, 'new', ?)",
).run(T);
await orderPaid(S(), D.prepare("SELECT * FROM pay WHERE id = 'Px1'").get());
await settle();
ok(
  got.at(-1).body.tg === 502 && got.at(-1).body.ref === 'Px1' && got.at(-1).body.until > T + 29 * DAY,
  'orderPaid → yuborildi',
);

// 5) VIP holati ustun
await S().set('vip_502', { until: T + 60 * DAY, oid: 'V1' });
ok((await apState(S(), 502)).kind === 'vip', 'VIP — kind vip');
await apSyncPk(S(), 'tg:502');
await settle();
ok(got.at(-1).body.kind === 'vip' && got.at(-1).body.until === T + 60 * DAY, 'tg:<tg> pk — VIP yuborildi');

// 6) sinov
D.prepare('INSERT INTO mem (pk, tg, fan, gr, name, ts) VALUES (?, ?, ?, ?, ?, ?)').run(
  'u:503:jh',
  503,
  'jh',
  null,
  'Sinov S.',
  T,
);
D.prepare("INSERT INTO sub (pk, until, trial, src, ts) VALUES ('u:503:jh', ?, 1, 'trial', ?)").run(T + 3 * DAY, T);
ok((await apState(S(), 503)).kind === 'trial', 'sinov — kind trial');

// 7) tarmoq xatosi → navbat; cut belgisi saqlanadi; cron qayta yuboradi va navbatni tozalaydi
down = true;
const n0 = got.length;
ok((await apSync(S(), 501, true)) === false, "xato — false (to'lov yiqilmaydi)");
await apSync(S(), 501);
const q = JSON.parse(D.prepare("SELECT v FROM kv WHERE k = 'apq_501'").get().v);
ok(q.cut === true, 'navbatda cut saqlandi');
ok(
  (await apsyncRetry(S())) === 0 && JSON.parse(D.prepare("SELECT v FROM kv WHERE k = 'apq_501'").get().v).n === 1,
  'cron: hamon yiqilgan — n = 1',
);
down = false;
ok(
  (await apsyncRetry(S())) === 1 && got.length === n0 + 1 && got.at(-1).body.cut === true,
  'cron qayta yubordi (cut bilan)',
);
ok(!D.prepare("SELECT 1 FROM kv WHERE k = 'apq_501'").get(), 'navbat tozalandi');
// urinishlar tugasa — tashlanadi
down = true;
await S().set('apq_501', { cut: false, n: APQ.tries - 1 });
await apsyncRetry(S());
down = false;
ok(!D.prepare("SELECT 1 FROM kv WHERE k = 'apq_501'").get(), `${APQ.tries} urinishdan keyin tashlandi`);

// 8) backfill: faol Premium/VIP/sinov akkauntlar, sahifalab
got.length = 0;
const r1 = await ADMIN_APSYNC['apsync.all'](S(), { n: 2 });
const r2 = await ADMIN_APSYNC['apsync.all'](S(), { n: 2, after: r1.next });
ok(r1.n === 2 && r1.next === 502 && r2.n === 1 && r2.next === null, 'backfill sahifalari');
ok(got.map(x => x.body.tg).join() === '501,502,503', 'backfill — 3 akkaunt yuborildi');
ok((await ADMIN_APSYNC['apsync.all'](S({}), {})).err === 'off', 'backfill sozlamasiz — off');

console.log(bad.length ? 'YIQILDI: ' + bad.join('; ') : `apsync: ${pass} ta tekshiruv o'tdi`);
process.exit(bad.length ? 1 : 0);
