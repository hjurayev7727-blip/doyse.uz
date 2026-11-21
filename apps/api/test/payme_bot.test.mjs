// Bot: Payme — asosiy to'lov usuli (09.10). Serversiz: node test/payme_bot.test.mjs (D1 soxta, Telegram'ga so'rov yo'q)
import { registerHooks } from 'node:module';
registerHooks({
  resolve: (spec, ctx, next) =>
    spec === 'cloudflare:workers'
      ? { url: 'data:text/javascript,export class DurableObject {}', shortCircuit: true }
      : next(spec, ctx),
});
await import('../src/tg.mjs'); // aylanma importlar — Worker'dagi kabi tg.mjs avval
const { payCardMsg, payPaymeMsg } = await import('../src/grow.mjs');
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 400) : ''));
const KV = { plan: { manual: 'Karta: 8600 1234 5678 9012 (Ali V.)' } },
  INS = [];
const S = {
  env: { PAYME_MERCHANT_ID: 'mid', PAYME_LIVE: '1', BOT_USERNAME: 'b' },
  get: async (k, d) => KV[k] ?? d,
  set: async (k, v) => {
    KV[k] = v;
  },
  del: async k => {
    delete KV[k];
  },
  db: {
    prepare: sql => ({
      bind: (...a) => ({
        first: async () => null,
        all: async () => ({ results: [] }),
        run: async () => {
          if (/INSERT INTO pay /.test(sql)) INS.push(a);
          return { meta: { changes: 1 } };
        },
      }),
      first: async () => null,
      all: async () => ({ results: [] }),
    }),
  },
};
const u = { r: 's', st: 'ok', pk: 'pk1', gr: '105', name: 'Aliyev Vali', lang: 'uz' };

let r = await payCardMsg(S, u);
ok(
  r.kb.inline_keyboard[0][0].callback_data === 'pm' && /Payme/.test(r.kb.inline_keyboard[0][0].text),
  'Payme — birinchi tugma',
  r.kb,
);
ok(
  /<b>Tavsiya etiladi: Payme<\/b>/.test(r.text) && r.text.indexOf('Payme') < r.text.indexOf('8600'),
  'matnda Payme kartadan oldin, HTML buzilmagan',
  r.text,
);
ok(r.kb.inline_keyboard[1].map(b => b.callback_data).join() === 'pc,pcy', 'tarif tugmalari saqlangan', r.kb);
ok(INS.length === 0, '«Premium» ko‘rishda buyurtma yaratilmaydi');
r = await payCardMsg(S, u, 'y');
ok(r.kb.inline_keyboard[0][0].callback_data === 'pmy', 'yillik tanlansa — pmy', r.kb);
r = await payPaymeMsg(S, u, 'y');
ok(
  INS.length === 1 && /^D[A-Z0-9]{9}$/.test(INS[0][0]) && INS[0][4] === 'payme' && INS[0][5] === 99000,
  'pmy → Payme buyurtmasi (yillik)',
  INS,
);
const url = r.kb?.inline_keyboard?.[0]?.[0]?.url || '';
ok(
  url.startsWith('https://checkout.paycom.uz/') &&
    atob(url.split('/').pop()).includes('ac.order_id=' + INS[0][0] + ';a=9900000'),
  'checkout havolasi',
  url,
);
r = await payPaymeMsg(S, { ...u, st: 'name' });
ok(!r.kb && INS.length === 1, 'ro‘yxatdan o‘tmagan — buyurtma yo‘q');

S.env.PAYME_LIVE = '';
r = await payCardMsg(S, u, 'm');
ok(
  !r.text.includes('Payme') && r.kb.inline_keyboard[0][0].callback_data === 'pc',
  'PAYME_LIVE yo‘q — avvalgidek faqat karta',
  r,
);
r = await payPaymeMsg(S, u);
ok(!r.kb && INS.length === 1, 'Payme o‘chiq — pm buyurtma yaratmaydi', r);
S.env.PAYME_LIVE = '1';
KV.plan.payme = 0;
r = await payCardMsg(S, u, 'm');
ok(!r.text.includes('Payme'), 'plan.payme = 0 — Payme yo‘q');
KV.plan.payme = 1;
KV.plan.manual_on = 0;
r = await payCardMsg(S, u, 'm');
ok(
  r.kb?.inline_keyboard?.[0]?.[0]?.callback_data === 'pm' &&
    !r.text.includes('8600') &&
    !r.text.includes('chek rasmini'),
  'karta o‘chiq, Payme bor — faqat Payme',
  r,
);

// v34: semestrdan yillikka — qolgan kunlar puli chegiriladi, yillik bugundan 365 kun
{
  const { priceFor, planOf, semCredit } = await import('../src/premium.mjs'),
    D = 864e5;
  const mk = (until, pay) => ({
    ...S,
    db: {
      prepare: sql => ({
        bind: () => ({
          first: async () => (/FROM sub/.test(sql) ? { until } : /FROM pay/.test(sql) ? pay : null),
          all: async () => ({ results: [] }),
        }),
      }),
    },
  });
  const S2 = mk(Date.now() + 68.5 * D, { method: 'payme', amount: 49000, days: 120 }),
    plan = await planOf(S2);
  let c = await semCredit(S2, 'pk1');
  ok(c?.days === 68 && c.sum === 27700, 'semCredit: 68 kun → 27 700', c);
  let p = await priceFor(S2, plan, 'pk1', 'y');
  ok(p.price === 71300 && p.days === 297 && p.credit === 27700, 'yillik: 99 000 − 27 700 = 71 300, 297 kun', p);
  p = await priceFor(S2, plan, 'pk1', 'm');
  ok(p.price === 19990 && !p.credit, 'oylikka chegirma yo‘q', p);
  ok(
    !(await semCredit(mk(Date.now() + 200 * D, { method: 'payme', amount: 71300, days: 297 }), 'pk1')),
    'oxirgisi yillik — qayta chegirilmaydi',
  );
  ok(
    !(await semCredit(mk(Date.now() - D, { method: 'payme', amount: 49000, days: 120 }), 'pk1')),
    'tugagan semestr — chegirma yo‘q',
  );
  c = await semCredit(mk(Date.now() + 60.2 * D, { method: 'stars', amount: 258, days: 120 }), 'pk1');
  ok(c?.sum === 24500, 'Stars semestr — 49 000 asosida', c);
}
console.log(`payme bot: ${pass} o‘tdi, ${fails.length} xato`);
for (const f of fails) console.log('  ✗ ' + f);
process.exit(fails.length ? 1 : 0);
