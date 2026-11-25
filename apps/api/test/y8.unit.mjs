// 8 ta yangi imkoniyat (src/y8.mjs, 25.11): kunlik kazus taymeri, prognoz chegarasi, pasport, liga, qonun (admin), AI limiti.
// Haqiqiy SQL (node:sqlite, schema.sql) + asl Store: node --import ./test/_cfstub.mjs test/y8.unit.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { Store } from '../src/store.mjs';
import { sha } from '../src/util.mjs';

const D = new DatabaseSync(':memory:');
D.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
for (const m of ['migrate_v31.sql'])
  try {
    D.exec(readFileSync(new URL('../' + m, import.meta.url), 'utf8'));
  } catch {}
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
const db = {
  prepare: stmt,
  batch: async list => {
    const r = [];
    for (const s of list) r.push(await s.all());
    return r;
  },
};
const ENV = { AI_ON: '1', AI_MOCK: '1', APP_URL: 'http://local', AI_BUDGET_USD: '50', SAYT_ADMINS: '9005' };
const mkS = () => new Store(db, ENV);
const put = (k, v) => D.prepare('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)').run(k, JSON.stringify(v));
const DAY = 864e5,
  day = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);
async function user(tg, name, extra = {}) {
  const pk = 'u:' + tg + ':jh',
    tok = 'tok' + String(tg).padEnd(30, 'x');
  D.prepare('INSERT INTO mem (pk, tg, fan, gr, name, ts) VALUES (?, ?, ?, ?, ?, ?)').run(
    pk,
    tg,
    'jh',
    extra.gr ?? null,
    name,
    Date.now(),
  );
  D.prepare("INSERT INTO tg_user (tg, r, lang, st, pk, blocked) VALUES (?, 's', 'uz', 'ok', ?, 0)").run(tg, pk);
  put('sk_' + (await sha(tok)), { tg, pk, gr: 'MEHMON', name, exp: Date.now() + DAY });
  return { pk, stok: tok };
}
import { PUBLIC_Y8, kazusOf, forecast, qonunClean, ligaRows } from '../src/y8.mjs';

const call = (a, b) => PUBLIC_Y8[a](mkS(), b);
let pass = 0;
const bad = [];
const ok = (c, m) => (c ? pass++ : bad.push(m));
const F = await user(9001, 'Karimov Ali'),
  A = await user(9005, 'Admin Aka');
put('prog_x', {});

ok(forecast(49, 40, null) === null, 'prognoz: kam javobda son yo‘q');
ok(forecast(100, 90, null).lv === 'A+' && forecast(100, 50, 80).pct === 62, 'prognoz: daraja va og‘irlik');

// kazus: start siz javob yo'q; to'g'ri javob; qayta javob o'zgarmaydi
ok((await call('y8.kz.ans', { stok: F.stok, c: 0 })).err === 'start', 'kazus: start siz — start');
const k1 = await call('y8.kz.start', { stok: F.stok });
ok(k1.ok && k1.q.o.length === 4 && k1.right === undefined, 'kazus: to‘g‘ri javob oldindan chiqmaydi');
const right = kazusOf(day).c;
const k2 = await call('y8.kz.ans', { stok: F.stok, c: right });
ok(k2.done && k2.good === 1 && k2.n === 1 && k2.okN === 1, 'kazus: to‘g‘ri ' + JSON.stringify(k2));
ok((await call('y8.kz.ans', { stok: F.stok, c: (right + 1) % 4 })).good === 1, 'kazus: ikkinchi javob o‘tmaydi');

const pr = await call('y8.prog', { stok: F.stok });
ok(pr.ok && pr.f === null && pr.n === 0, 'prog: ma’lumot yo‘q — bo‘sh');
const p = await call('y8.pas', { stok: F.stok });
const pub = await call('y8.pas.pub', { id: p.id });
ok(
  p.ok && pub.ok && pub.name === p.name && !JSON.stringify(pub).includes(F.pk),
  'pasport: ommaviy ko‘rinishda pk yo‘q',
);
ok((await call('y8.pas.pub', { id: 'zz' })).err === 'none', 'pasport: yaroqsiz id');

ok((await call('y8.liga.set', { stok: F.stok, u: 'x' })).err === 'bad', 'liga: noma’lum OTM');
const l = await call('y8.liga.set', { stok: F.stok, u: 'tdyu' });
ok(l.ok && l.my === 'tdyu', 'liga: OTM tanlandi');
ok((await call('y8.liga.set', { stok: F.stok, u: 'samdu' })).err === 'week', 'liga: haftada 1 marta');
ok(
  ligaRows(
    [
      { pk: 'a', p: 5 },
      { pk: 'b', p: 7 },
    ],
    { a: 'tdyu', b: 'tdyu' },
  )[0].xp === 24,
  'liga: yig‘indi',
);

ok(qonunClean({ t: 'T', d: 'D', url: 'https://evil.uz/x' }) === null, 'qonun: faqat lex.uz');
const item = { t: 'O‘zgarish', d: 'Matn', url: 'https://lex.uz/docs/1', qs: [{ q: 'S?', o: ['a', 'b'], c: 1 }] };
ok((await call('y8.qonun.add', { stok: F.stok, ...item })).err === 'auth', 'qonun: talaba qo‘sha olmaydi');
const q = await call('y8.qonun.add', { stok: A.stok, ...item });
ok(q.ok && q.list.length === 1 && q.admin === 1, 'qonun: admin qo‘shdi ' + JSON.stringify(q));

// AI: bepulga kuniga 1; kill-switch
const text = 'Sudga da’vo arizasi. '.repeat(10);
const h1 = await call('y8.hujjat', { stok: F.stok, k: 'ariza', text });
ok(h1.ok && h1.ball === 70, 'hujjat: mock baho ' + JSON.stringify(h1));
await new Promise(z => setTimeout(z, 3100));
ok((await call('y8.hujjat', { stok: F.stok, k: 'ariza', text })).err === 'pro', 'AI: bepul 2-sinov — pro');
const s1 = await call('y8.sud', {
  stok: A.stok,
  k: 'ogirlik',
  side: 'advokat',
  text: 'Himoyam ostidagi shaxs aybsiz deb hisoblayman.',
});
ok(s1.ok && s1.turn === 1 && !s1.done, 'sud: 1-yurish ' + JSON.stringify(s1));
await new Promise(z => setTimeout(z, 3100));
const s2 = await call('y8.sud', { stok: A.stok, k: 'ogirlik', text: 'Zo‘rlik ishlatilmagan, buni isbotlang.' });
ok(s2.ok && s2.turn === 2, 'sud: 2-yurish kunlik sinovni yemaydi ' + JSON.stringify(s2));
ENV.AI_ON = '0';
ok((await call('y8.hujjat', { stok: A.stok, k: 'ariza', text })).err === 'off', 'AI o‘chiq — off');

// saytdagi AI ustoz Mini App'dan (stok): auth o'tadi (o'chiq/kalitsiz — off), soxta stok — auth
ENV.AI_ON = '1';
ENV.ANTHROPIC_API_KEY = 'x';
const { PUBLIC_SAYT4 } = await import('../src/sayt4.mjs').then(m => ({
  PUBLIC_SAYT4: Object.values(m).find(v => v?.['web.ai.ask']),
}));
ok(
  (await PUBLIC_SAYT4['web.ai.ask'](mkS(), { stok: 'z'.repeat(32), q: 'Savol bor' })).err === 'auth',
  'AI ustoz: soxta stok — auth',
);
put('aib_' + new Date().toISOString().slice(0, 7), { usd: 99, n: 1 });
ok(
  (await PUBLIC_SAYT4['web.ai.ask'](mkS(), { stok: F.stok, q: 'Savol bor' })).err === 'budget',
  'AI ustoz: stok bilan kirdi (byudjetgacha yetdi)',
);

console.log(bad.length ? 'YIQILDI:\n - ' + bad.join('\n - ') : `y8.unit: ${pass}/${pass} OK`);
process.exit(bad.length ? 1 : 0);
