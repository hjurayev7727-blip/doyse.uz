// 16.12 (P4): «Xato topdingizmi?» — haqiqiy worker, xotiradagi baza; Telegram stub (hech narsa tashqariga ketmaydi).
// node --import ./test/_cfstub.mjs test/xatoxabar.unit.mjs
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { Store } from '../src/store.mjs';
import { session } from '../src/sayt.mjs';
import { murReply } from '../src/murojaat.mjs';

const D = new DatabaseSync(':memory:');
D.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
D.exec(
  'CREATE TABLE IF NOT EXISTS tg_user (tg INTEGER PRIMARY KEY, r TEXT, lang TEXT, phone TEXT, st TEXT, tmp TEXT, opt TEXT, ts INTEGER, seen INTEGER, blocked INTEGER DEFAULT 0, pk TEXT, gr TEXT, name TEXT)',
);
const kut = () => new Promise(r => setTimeout(r, 1 + Math.random() * 4));
const prepare = q => {
  const st = D.prepare(q);
  let a = [];
  const hamma = () => ({ results: st.all(...a), meta: {} });
  const o = {
    bind: (...x) => ((a = x), o),
    run: async () => (await kut(), { meta: { changes: Number(st.run(...a).changes) } }),
    first: async () => (await kut(), st.get(...a) ?? null),
    all: async () => (await kut(), hamma()),
    _h: hamma,
  };
  return o;
};
const DB = { prepare, batch: async L => L.map(s => s._h()) };
const env = { DB, APP_URL: 'https://doyse.uz' };
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };
globalThis.__once38 = globalThis.__chs2911 = globalThis.__ch2911 = 1;
const ketdi = [];
let tgOk = true;
globalThis.fetch = async (url, init) => {
  if (!String(url).startsWith('http://tg/')) throw new Error('tarmoq yopiq');
  ketdi.push(JSON.parse(init.body));
  return { ok: tgOk, json: async () => ({ ok: tgOk, result: { message_id: 1 } }) };
};
const W = (await import('../src/index.mjs')).default;
const so = async (a, b = {}) =>
  (
    await W.fetch(
      new Request('https://doyse.uz/api', {
        method: 'POST',
        headers: { 'CF-Connecting-IP': '10.0.0.1' },
        body: JSON.stringify({ a, ...b }),
      }),
      env,
      { waitUntil: p => p?.catch?.(() => {}) },
    )
  ).json();
const tok = async (tg, n) => (await session(new Store(DB, env), tg, n)).token;
const qatorlar = tg =>
  D.prepare("SELECT k, v FROM kv WHERE k LIKE 'xsh!_%' ESCAPE '!'")
    .all()
    .map(r => ({ k: r.k, ...JSON.parse(r.v) }))
    .filter(x => x.tg === tg);
const A = await tok(1001, 'Ali <b>Valiyev</b>');
const X = {
  id: 'jh-m03:4',
  fan: 'jh',
  q: 'Jinoyat <nima> & nega?',
  url: '/mashq/mavzu?set=jh-m03',
  t: 'Javob B <a href="x">',
};

assert.equal((await so('xato.savol', X)).err, 'auth', 'kirmagan odam yubora olmaydi');
assert.equal((await so('xato.savol', { ...X, token: A, t: ' a ' })).err, 'short');
assert.equal((await so('xato.savol', { ...X, token: A, id: '', q: '' })).err, 'id');

// token/chat yo'q: xabar bazada qoladi, o'quvchiga baribir rahmat
assert.deepEqual(await so('xato.savol', { ...X, token: A }), { ok: 1 });
assert.equal(ketdi.length, 0);
let [r] = qatorlar(1001);
assert.deepEqual([r.id, r.fan, r.url, r.tg, r.sent], ['jh-m03:4', 'jh', '/mashq/mavzu?set=jh-m03', 1001, 0]);
// bir savolga bir marta — ID boshqacha kelsa ham (savollar har raundda aralashadi)
assert.equal((await so('xato.savol', { ...X, token: A, id: 'jh-m03:9' })).takror, 1);
assert.equal(qatorlar(1001).length, 1);

// Telegram bor: egasiga, hamma matn escape qilingan
Object.assign(env, { BOT_TOKEN: '1:x', SAYT_ADMINS: '77, 3', TG_API: 'http://tg' });
const B = await tok(1002, 'Ali <b>Valiyev</b>');
assert.deepEqual(await so('xato.savol', { ...X, token: B }), { ok: 1 });
assert.equal(ketdi.length, 1);
const m = ketdi[0];
assert.equal(String(m.chat_id), '77');
assert.equal(m.parse_mode, 'HTML');
assert.deepEqual(m.text.match(/<[^>]*>/g), ['<b>', '</b>', '<b>', '</b>', '<b>', '</b>'], 'faqat o‘zimizning teglar');
for (const s of [
  '#u1002',
  'Fan: Jinoyat huquqi',
  'Savol ID: jh-m03:4',
  'https://doyse.uz/mashq/mavzu?set=jh-m03',
  '&lt;nima&gt; &amp; nega?',
  'Javob B &lt;a',
])
  assert.ok(m.text.includes(s), s);
assert.equal(qatorlar(1002)[0].sent, 1);
// egasi Reply qilsa — javob o'quvchiga (mavjud murojaat yo'li); Telegram teglarni olib tashlab qaytaradi
const S = new Store(DB, env);
assert.equal(
  await murReply(S, env, {
    from: { id: 77 },
    chat: { id: 77 },
    text: 'Tuzatildi',
    reply_to_message: { text: m.text.replace(/<[^>]*>/g, '') },
  }),
  true,
);
assert.equal((await S.get('mur_1002')).at(-1).t, 'Tuzatildi');

// bir vaqtda ikki bosish — bitta xabar
ketdi.length = 0;
const C = await tok(1003, 'Vali');
const P = await Promise.all([1, 2, 3].map(() => so('xato.savol', { ...X, token: C })));
assert.equal(P.filter(x => x.ok && !x.takror).length, 1);
assert.equal(ketdi.length, 1);

// veb-hisob (Telegramsiz): matndagi «#u…» ga javob ketib qolmasin
ketdi.length = 0;
const G = await tok(-3000000000000123, 'Google');
assert.equal((await so('xato.savol', { ...X, token: G, t: 'xato #u1002' })).ok, 1);
assert.equal(
  await murReply(S, env, {
    from: { id: 77 },
    chat: { id: 77 },
    text: 'javob',
    reply_to_message: { text: ketdi[0].text },
  }),
  false,
);

// begona manzil qabul qilinmaydi
for (const [url, i] of [
  ['https://yomon.uz/x', 1],
  ['//yomon.uz', 2],
  ['javascript:alert(1)', 3],
])
  await so('xato.savol', { ...X, token: C, q: 'u' + i, url });
assert.ok(
  qatorlar(1003)
    .filter(x => /^u\d/.test(x.q))
    .every(x => x.url === '/'),
);

// Telegram ishlamasa ham xabar yo'qolmaydi
tgOk = false;
const E = await tok(1004, 'Hasan');
assert.equal((await so('xato.savol', { ...X, token: E })).ok, 1);
assert.equal(qatorlar(1004)[0].sent, 0);
tgOk = true;

// kunlik chegara: 10 ta, ortig'i bazada ham qolmaydi (ertaga shu savolni yubora oladi)
const F = await tok(1005, 'Husan');
const L = [];
for (let i = 0; i < 12; i++) L.push(await so('xato.savol', { ...X, token: F, q: 'savol ' + i }));
assert.deepEqual([L.filter(x => x.ok).length, L.at(-1).err, qatorlar(1005).length], [10, 'limit', 10]);
console.log('xatoxabar.unit: hammasi o‘tdi');
