// Mini App v6 so'rovi (16.11): duel.new {to} — faqat do'stga to'g'ridan-to'g'ri chaqiruv + bot xabari (capTakeTg), top — «me: 1» keshdan keyin ham.
// node --import ./test/_cfstub.mjs test/duel.unit.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { Store } from '../src/store.mjs';
import { sha } from '../src/util.mjs';
import { PUBLIC_HUB } from '../src/center.mjs';
import { friendId } from '../src/mini6.mjs';
import { quietTK } from '../src/xabarcap.mjs'; // 22:00–08:00 (Toshkent) chaqiruv yuborilmaydi — test soatga bog'liq bo'lmasin

const D = new DatabaseSync(':memory:');
D.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
for (const m of ['migrate_v31.sql'])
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
    for (const s of list) r.push(await s.all());
    return r;
  },
};
const SENT = [];
const OUTBOX = {
  idFromName: () => 'main',
  get: () => ({
    fetch: async (_u, o) => {
      SENT.push(...JSON.parse(o.body).items);
      return new Response('ok');
    },
  }),
};
const mkS = () => {
  const s = new Store(db, { OUTBOX, BOT_USERNAME: 'doyse_uz_bot' });
  s.dev = 1;
  return s;
};
const call = async (a, b) => {
  const S = mkS();
  const r = await PUBLIC_HUB[a](S, b);
  S._obFlush?.();
  await S._obp;
  return r;
};
const DAY = 864e5,
  T = Date.now();
async function user(tg, name) {
  const pk = 'u:' + tg + ':jh',
    tok = ('tk' + tg).padEnd(40, 'x');
  D.prepare('INSERT INTO mem (pk, tg, fan, gr, name, ts) VALUES (?, ?, ?, ?, ?, ?)').run(pk, tg, 'jh', null, name, T);
  D.prepare("INSERT INTO tg_user (tg, r, lang, st, pk, blocked) VALUES (?, 's', 'uz', 'ok', ?, 0)").run(tg, pk);
  D.prepare('INSERT INTO kv (k, v) VALUES (?, ?)').run(
    'sk_' + (await sha(tok)),
    JSON.stringify({ tg, pk, gr: 'MEHMON', name, exp: T + DAY }),
  );
  D.prepare("INSERT INTO sub (pk, until, trial, src, ts) VALUES (?, ?, 0, 'payme', ?)").run(pk, T + 10 * DAY, T);
  return { pk, tg, stok: tok };
}
let pass = 0;
const bad = [];
const ok = (c, m, x) => (c ? pass++ : bad.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 300) : '')));

const A = await user(9201, 'Karimov Ali'),
  B = await user(9202, 'Valiyev Bek'),
  C = await user(9203, 'Toshev Sardor');
D.prepare("INSERT INTO duel (id, a, an, b, bn, qids, st, ts) VALUES ('Dold0001', ?, 'A', ?, 'B', '[]', 'done', ?)").run(
  A.pk,
  B.pk,
  T - DAY,
); // A va B — do'st

let r = await call('duel.new', { stok: A.stok, to: await friendId(C.pk) });
ok(r.err === 'friend', 'do‘st bo‘lmaganga — friend', r);
r = await call('duel.new', { stok: A.stok, to: await friendId(B.pk) });
ok(r.ok && r.to === 1 && r.sent === (quietTK() ? 0 : 1) && /startapp=duel_D/.test(r.link), 'do‘stga chaqiruv', r);
const m = SENT.find(x => x.p.chat_id === B.tg);
if (quietTK()) ok(!m, 'jim soatda do‘stga xabar yuborilmaydi', m);
else
  ok(
    m && m.p.reply_markup.inline_keyboard[0][0].url === r.link && /duelga chaqirdi/.test(m.p.text),
    'do‘stga bot xabari (startapp tugma)',
    m,
  );
ok(
  D.prepare("SELECT n FROM cap WHERE tg = ? AND day LIKE 'x:%'").get(B.tg)?.n === 1 ||
    (() => {
      const h = new Date(T + 5 * 3600e3).getUTCHours();
      return h < 8 || h >= 22;
    })(),
  'xabar umumiy me‘yordan o‘tdi (capTakeTg)',
);
ok((await call('duel.join', { stok: C.stok, id: r.id })).err === 'busy', 'begona chaqiruvga qo‘shila olmaydi');
ok((await call('duel.join', { stok: B.stok, id: r.id })).ok === 1, 'atalgan do‘st qo‘shiladi');
r = await call('duel.new', { stok: A.stok });
ok(r.ok && !r.to && /startapp=duel_/.test(r.link), '`to` siz — eski xulq (havola)', r);

// top: «me» — so'rov egasiga qarab, keshdan keyin ham
const day = new Date(T + 5 * 3600e3).toISOString().slice(0, 10);
for (const [u, n] of [
  [A, 30],
  [B, 20],
  [C, 10],
])
  D.prepare('INSERT INTO act (pk, day, n, ok) VALUES (?, ?, ?, ?)').run(u.pk, day, n, n);
const t1 = await call('top', { stok: A.stok }),
  t2 = await call('top', { stok: B.stok }),
  t3 = await call('top', {});
const mine = t =>
  t.list
    .filter(x => x.me)
    .map(x => x.name)
    .join();
ok(t1.list.length >= 3 && t1.list.filter(x => x.me).length === 1, 'top: o‘zimda me: 1', t1.list);
ok(mine(t2) && mine(t2) !== mine(t1), 'top: keshdan — boshqa egaga boshqa qator', [mine(t1), mine(t2)]);
ok(
  !t3.list.some(x => x.me) && !t3.list.some(x => '_k' in x || '_pk' in x || 'pk' in x),
  'top: kirmagan — me yo‘q, ichki maydonlar chiqmaydi',
);

// 28.11: tanga stavkasi — garov, bekor qilsa qaytadi, g'olib 2× (−10%)
{
  const { giveCoins, coinBal } = await import('../src/v33.mjs');
  await giveCoins(mkS(), A.pk, 1000);
  await giveCoins(mkS(), B.pk, 1000);
  const a0 = await coinBal(mkS(), A.pk),
    b0 = await coinBal(mkS(), B.pk);
  let s = await call('duel.new', { stok: A.stok, stake: 300 });
  ok(s.ok && s.stake === 300 && (await coinBal(mkS(), A.pk)) === a0 - 300, 'stavka: garov yechildi', s);
  ok(
    (await call('duel.cancel', { stok: A.stok, id: s.id })).ok && (await coinBal(mkS(), A.pk)) === a0,
    'stavka: bekor — qaytdi',
  );
  ok((await call('duel.new', { stok: A.stok, stake: 999999 })).err === 'coins', 'stavka: tanga yetmasa — yo‘q');
  s = await call('duel.new', { stok: A.stok, stake: 300 });
  ok(
    (await call('duel.join', { stok: B.stok, id: s.id })).ok && (await coinBal(mkS(), B.pk)) === b0 - 300,
    'stavka: raqib ham qo‘ydi',
  );
  const ap = Array.from({ length: 10 }, (_, i) => ({ ok: i < 7, t: 1000 })),
    bp = Array.from({ length: 10 }, (_, i) => ({ ok: i < 3, t: 1000 }));
  D.prepare('UPDATE duel SET ap = ?, bp = ?, t0 = ? WHERE id = ?').run(
    JSON.stringify(ap),
    JSON.stringify(bp),
    T - 3600e3,
    s.id,
  );
  const st = await call('duel.state', { stok: A.stok, id: s.id });
  ok(
    st.st === 'end' && st.prize === 540 && (await coinBal(mkS(), A.pk)) === a0 - 300 + 540,
    'stavka: g‘olib 540 oldi (7 to‘g‘ri javob < 10 — 28.11 qoidasida tanga yo‘q)',
    { p: st.prize, bal: await coinBal(mkS(), A.pk), a0 },
  );
}
if (bad.length) {
  console.error('XATO:\n ✗ ' + bad.join('\n ✗ '));
  process.exit(1);
}
console.log(`duel.unit: ${pass} o'tdi, 0 yiqildi`);
