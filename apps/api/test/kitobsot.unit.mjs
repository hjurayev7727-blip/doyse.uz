// Kitob sotuvi (12.12): elektron — Payme buyurtma → orderPaid → kv kb_<id>_<tg>; bosma — forma tekshiruvi.
// node --import ./test/_cfstub.mjs test/kitobsot.unit.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

let T = Date.parse('2026-11-20T10:00:00+05:00'); // 11.11 aksiyasidan keyin — narx 19 990
const realNow = Date.now;
Date.now = () => T;
const DAY = 864e5;

const { Store } = await import('../src/store.mjs');
const { sha } = await import('../src/util.mjs');
const P = await import('../src/premium.mjs');
const {
  PUBLIC_PREMIUM,
  ADMIN_PREMIUM,
  orderPaid,
  orderGet,
  orderCancel,
  grantDays,
  premiumOf,
  priceFor,
  planOf,
  manualOrder,
  starsPaid,
  paymeHandler,
  clickHandler,
  payReturnUrl,
} = P;

const D = new DatabaseSync(':memory:');
D.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
for (const m of ['migrate_v31.sql', 'migrate_v35_audit.sql'])
  try {
    D.exec(readFileSync(new URL('../' + m, import.meta.url), 'utf8'));
  } catch {}
let failOn = null; // shu regexga mos so'rov batch ichida yiqiladi (baza xatosini taqlid)
const isRead = q => /^\s*(SELECT|WITH)/i.test(q) || /\bRETURNING\b/i.test(q);
function stmt(q) {
  const st = D.prepare(q);
  let a = [];
  const o = {
    q,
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
    exec() {
      if (failOn?.test(q)) throw new Error('D1 xato (sinov)');
      return isRead(q)
        ? { results: st.all(...a), meta: {} }
        : { results: [], meta: { changes: Number(st.run(...a).changes) } };
    },
  };
  return o;
}
const db = {
  prepare: stmt,
  batch: async list => {
    D.exec('BEGIN');
    try {
      const r = list.map(s => s.exec());
      D.exec('COMMIT');
      return r;
    } catch (e) {
      D.exec('ROLLBACK');
      throw e;
    }
  },
};
const ENV = {
  PAYME_MERCHANT_ID: 'm123',
  PAYME_KEY: 'test-payme-key',
  PAYME_LIVE: '1',
  CLICK_SERVICE_ID: '11111',
  CLICK_MERCHANT_ID: '22222',
  CLICK_SECRET: 'test-click-secret',
  BOT_USERNAME: 'doyse_uz_bot',
  APP_URL: 'https://doyse.uz',
};
const mkS = () => {
  const s = new Store(db, ENV);
  s.dev = 1;
  return s;
};
let pass = 0;
const bad = [];
const ok = (c, m, x) => (c ? pass++ : bad.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 300) : '')));
const md5 = s => createHash('md5').update(s).digest('hex');
const subOf = pk => D.prepare('SELECT * FROM sub WHERE pk = ?').get(pk);
async function user(tg, name) {
  const pk = 'u:' + tg + ':jh',
    tok = ('tok' + tg).padEnd(40, 'x');
  D.prepare('INSERT INTO mem (pk, tg, fan, gr, name, ts) VALUES (?, ?, ?, ?, ?, ?)').run(pk, tg, 'jh', null, name, T);
  D.prepare("INSERT INTO tg_user (tg, r, lang, st, pk, blocked) VALUES (?, 's', 'uz', 'ok', ?, 0)").run(tg, pk);
  D.prepare('INSERT INTO kv (k, v) VALUES (?, ?)').run(
    'sk_' + (await sha(tok)),
    JSON.stringify({ tg, pk, gr: 'MEHMON', name, exp: T + 30 * DAY }),
  );
  return { pk, tg, stok: tok, w: { pk, gr: 'MEHMON', name, tg } };
}
const K = await import('../src/kitobsot.mjs');
const tok = (await user(501, 'Ali')).stok;
await mkS().set('plan', { manual: 'Karta: 8600 0000 0000 0001. Narx 19 990 so‘m.' });
const S = mkS();
let r = await K.PUBLIC_KITOBSOT['web.kitob.buy'](S, { stok: tok, id: 'dha' });
ok(r.ok && r.url && r.amount === 5000, 'payme buyurtma', r);
const row = D.prepare('SELECT * FROM pay WHERE id = ?').get(r.id);
ok(row && row.gr === 'kb' && row.note === 'kb:dha' && row.status === 'new', 'pay qatori', row);
ok(!(await K.kitobOlinganmi(S, 501, 'dha')), 'to‘lovgacha yopiq');
const o = await P.orderGet(mkS(), r.id);
const p = await orderPaid(mkS(), o, 'ext1');
ok(p.status === 'paid', 'orderPaid', p);
ok(await K.kitobOlinganmi(mkS(), 501, 'dha'), 'to‘lovdan keyin ochiq');
ok(!(await K.kitobOlinganmi(mkS(), 501, 'qonunchilik-1')), 'boshqa kitob yopiq');
const p2 = await orderPaid(mkS(), { ...o, status: 'new' }, 'ext1');
ok(p2.dup, 'takror to‘lov dup', p2);
r = await K.PUBLIC_KITOBSOT['web.kitob.buy'](mkS(), { stok: tok, id: 'dha' });
ok(r.err === 'owned', 'qayta sotib olinmaydi', r);
r = await K.PUBLIC_KITOBSOT['web.kitob.buy'](mkS(), { stok: tok, id: 'yoq' });
ok(r.err === 'k', 'noma’lum kitob', r);
r = await K.PUBLIC_KITOBSOT['web.kitob.buy'](mkS(), { id: 'dha' });
ok(r.err === 'auth', 'kirmagan', r);
r = await K.PUBLIC_KITOBSOT['web.kitob.bosma'](mkS(), {
  stok: tok,
  id: 'qonunchilik-1',
  tur: 'rangli',
  ism: 'Ali',
  tel: '+998 90 123 45 67',
  manzil: 'Qarshi',
  soni: 2,
});
ok(r.ok && r.jami === 110000, 'bosma buyurtma', r);
ok(r.url, 'bosma Payme havolasi', r);
const prow = D.prepare('SELECT * FROM pay WHERE id = ?').get(r.id);
ok(prow && prow.gr === 'kbb' && prow.amount === 110000 && prow.status === 'new', 'bosma pay qatori', prow);
const pp = await orderPaid(mkS(), await P.orderGet(mkS(), r.id), 'ext2');
ok(pp.status === 'paid', 'bosma to‘landi', pp);
ok(!(await K.kitobOlinganmi(mkS(), 501, 'qonunchilik-1')), 'bosma elektronni ochmaydi');
r = await K.PUBLIC_KITOBSOT['web.kitob.bosma'](mkS(), {
  stok: tok,
  id: 'dha',
  tur: 'rangli',
  ism: 'Ali',
  tel: 'x',
  manzil: 'Qarshi',
});
ok(r.err === 'forma', 'telefon tekshiruvi', r);
r = await K.PUBLIC_KITOBSOT['web.kitob.bosma'](mkS(), {
  stok: tok,
  id: 'dha',
  tur: 'pdf',
  ism: 'Ali',
  tel: '+998901234567',
  manzil: 'Q',
});
ok(r.err === 'args', 'bosma turi', r);
Date.now = realNow;
console.log('kitobsot.unit: ' + pass + ' o‘tdi, ' + bad.length + ' yiqildi');
if (bad.length) {
  console.log(bad.join('\n'));
  process.exit(1);
}
