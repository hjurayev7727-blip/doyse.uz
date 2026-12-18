// 16.11 bot tuzatishlari: initData 24 soat, umumiy xabar me'yori (capTake → xabarcap), 20:00 seriya eslatmasi (akkaunt bo'yicha, bitta so'rov).
// Haqiqiy SQL (node:sqlite, schema.sql): node --import ./test/_cfstub.mjs test/bot16.unit.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { Store } from '../src/store.mjs';
import { checkInitData, signInitData } from '../src/tg.mjs';
import { capTake, engageHourly, STREAK_N } from '../src/engage.mjs';
import { dayTK } from '../src/util.mjs';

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
// soat Toshkent kunduzi 10:00 ga qotiriladi — natija test qachon yurgizilganiga bog'liq bo'lmasin
const real0 = Date.now,
  shift = Date.parse(new Date(real0() + 5 * 3600e3).toISOString().slice(0, 10) + 'T05:00:00Z') - real0();
Date.now = () => real0() + shift;
let pass = 0;
const bad = [];
const ok = (c, m) => (c ? pass++ : bad.push(m));

// --- initData: 24 soat, imzo ---
const TOK = '123:abc',
  user = { id: 42, first_name: 'Ali' };
const fresh = await signInitData(TOK, user);
ok((await checkInitData(fresh, TOK))?.user.id === 42, "yangi initData — o'tadi");
const real = Date.now;
Date.now = () => real() - 25 * 3600e3;
const old = await signInitData(TOK, user);
Date.now = real;
ok((await checkInitData(old, TOK)) === null, '25 soatlik initData — rad (avval 7 kun edi)');
const p = new URLSearchParams(fresh);
p.set(
  'hash',
  p.get('hash').replace(/.$/, c => (c === '0' ? '1' : '0')),
);
ok(
  (await checkInitData(p.toString(), TOK)) === null && (await checkInitData(fresh, '999:zzz')) === null,
  'buzilgan imzo / boshqa token — rad',
);
// 25.11: A+ bot initData qayta imzolanganda start_param saqlanadi (index.mjs, yagona Mini App)
{
  const w = await checkInitData(await signInitData(TOK, user, 'sert'), TOK);
  ok(w?.user.id === 42 && w.start === 'sert', 'start_param bilan qayta imzo — o‘tadi, start saqlanadi');
}

// --- capTake: hamma kind bitta me'yorda (Toshkent kunduzi bo'lsa) ---
const S = new Store(db, {});
const day = true;
const got = [];
for (const k of ['core', 'imp', 'norm', 'core']) got.push(await capTake(S, 5001, k));
ok(
  day ? got.join() === 'true,true,true,false' : got.every(x => !x),
  'capTake: core/imp/norm umumiy 3 ta (tunda — 0): ' + got,
);
ok(await capTake(S, 5001, 'must'), 'capTake must → seminar istisnosi (chegaradan keyin ham)');

// --- 20:00 seriya eslatmasi: akkauntning hamma profillari; bitta guruhlangan so'rov ---
const T = Date.now(),
  d0 = dayTK(T),
  dY = dayTK(T - 864e5);
const addU = (tg, name, pks) => {
  D.prepare(
    "INSERT INTO tg_user (tg, r, lang, st, pk, name, blocked, opt) VALUES (?, 's', 'uz', 'ok', ?, ?, 0, '{}')",
  ).run(tg, pks[0], name);
  pks.forEach((pk, i) => {
    D.prepare('INSERT INTO mem (pk, tg, fan, name, ts) VALUES (?, ?, ?, ?, ?)').run(pk, tg, ['jh', 'dhn'][i], name, T);
  });
};
addU(6001, 'Karimov Ali', ['u:6001:jh', 'u:6001:dhn']); // bugun JH 4 + DHN 7 = 11 → eslatma kerak emas (avval xato ketardi)
addU(6002, 'Valiyev Bek', ['u:6002:jh']); // bugun 3, kecha 12 → «1 kunlik seriya, yana 7»
addU(6003, 'Toshev Olim', ['u:6003:jh']); // 8 kun oldin faol → ro'yxatda yo'q
const act = (pk, d, n) => D.prepare('INSERT INTO act (pk, day, n, ok) VALUES (?, ?, ?, ?)').run(pk, d, n, n);
act('u:6001:jh', d0, 4);
act('u:6001:dhn', d0, 7);
act('u:6002:jh', d0, 3);
act('u:6002:jh', dY, 12);
act('u:6003:jh', dayTK(T - 8 * 864e5), 20);
const sent = [];
const env = {
  BOT_TOKEN: 'x',
  OUTBOX: {
    idFromName: () => 0,
    get: () => ({
      fetch: async (u, o) => {
        sent.push(...JSON.parse(o.body).items);
        return { ok: true };
      },
    }),
  },
};
const S2 = new Store(db, env, { waitUntil: x => x });
let q = 0;
const prep = db.prepare;
db.prepare = sql => {
  q++;
  return prep(sql);
};
const out = await engageHourly(S2, { h: 20, dow: 1 });
db.prepare = prep;
await new Promise(r => setTimeout(r, 400));
const to = sent.map(x => x.p.chat_id);
if (day) {
  ok(
    out.eve === 1 && to.join() === '6002',
    '20:00: faqat 6002 ga (6001 — ikki fanda 11 ta, 6003 — faolsiz): ' + JSON.stringify({ eve: out.eve, to }),
  );
  ok(
    // 18.12 (Sultan karta 7): eslatma Doysecha rasmi bilan (sendPhoto, matn caption'da)
    sent[0]?.m === 'sendPhoto' &&
      /Seriyamiz 1 kun/.test(sent[0]?.p.caption || '') &&
      /yana atigi 7 ta/.test(sent[0]?.p.caption || '') &&
      sent[0].p.reply_markup.inline_keyboard[0].length === 1,
    'matn va bitta tugma: ' + JSON.stringify(sent[0]),
  );
} else ok(out.eve === 0, "tunda me'yor — 0");
ok(q < 20, "kechki eslatma: so'rovlar soni foydalanuvchilar soniga bog'liq emas — " + q);
ok(STREAK_N === 10, 'STREAK_N eksport');

console.log(bad.length ? 'YIQILDI:\n - ' + bad.join('\n - ') : `bot16.unit: ${pass} o'tdi, 0 yiqildi`);
process.exit(bad.length ? 1 : 0);
