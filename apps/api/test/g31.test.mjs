// v32: o'yinlar (faqat Premium) va yangilik qoralamalari. node test/g31.test.mjs (oldindan: sh test/reset.sh; wrangler dev --local --port 8787)
import { createHmac } from 'node:crypto';
const BASE = 'http://127.0.0.1:8787/api',
  TOKEN = '123456:TEST-token-only-for-local';
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 300) : ''));
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
const ini = id => {
  const p = new URLSearchParams({
    auth_date: String(Math.floor(Date.now() / 1000)),
    query_id: 'AAA',
    user: JSON.stringify({ id, first_name: 'G' }),
  });
  const d = [...p.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([k, v]) => k + '=' + v)
    .join('\n');
  p.set(
    'hash',
    createHmac('sha256', createHmac('sha256', 'WebAppData').update(TOKEN).digest()).update(d).digest('hex'),
  );
  return p.toString();
};
const TOK = (await api({ a: 'login', pw: 'testparol1' })).tok,
  A = o => api({ tok: TOK, ...o });
const ID = 873000000 + Math.floor(Math.random() * 1e5);
let r = await api({ a: 'tg.reg', init: ini(ID), name: 'Oyinchi Aziz' });
const st = r.stok;
r = await api({ a: 'g31.list', stok: st });
ok(
  r.ok &&
    r.prem === 0 &&
    r.games
      .filter(g => g.st === 'open')
      .map(g => g.id)
      .join() === 'yomgir,zanjir,boron,juft,tasnif' &&
    r.games.find(g => g.id === 'modda').at,
  'ro‘yxat: 5 ochiq (13.10: Bo‘ron, Juftlash, Tasnif), qolgani sana bilan',
  r,
);
r = await api({ a: 'g31.start', stok: st, id: 'yomgir' });
ok(r.err === 'premium', 'Premiumsiz — yo‘q', r);
r = await api({ a: 'g31.start', stok: st, id: 'modda' });
ok(r.err === 'soon', 'yopiq o‘yin', r);
await A({ a: 'plan.free', gr: 'MEHMON', free: 1 });
r = await api({ a: 'g31.start', stok: st, id: 'yomgir' });
ok(
  r.ok && r.cards.length === 40 && r.cards.every(c => c.o.length === 4 && c.o[c.c] && new Set(c.o).size === 4 && c.d),
  'yomg‘ir: 40 karta, 4 xil variant',
  r.cards?.[0],
);
r = await api({ a: 'g31.start', stok: st, id: 'zanjir' });
ok(
  r.ok &&
    r.cases.length === 5 &&
    r.cases.every(z => z.steps.length === 3 && z.steps.every(s => s.o.length === 4 && s.c >= 0 && s.c < 4 && s.s)),
  'zanjir: 5 holat × 3 qadam, manba bilan',
  r.cases?.[0],
);
r = await api({ a: 'g31.finish', stok: st, id: 'yomgir', n: 20, ok: 15 });
ok(r.ok && r.best === 15, 'natija saqlandi', r);
r = await api({ a: 'me.stats', stok: st });
ok(r.ok && r.total >= 20, 'faollikka yozildi', r.total);
r = await A({ a: 'g31.set', id: 'boron', st: 'open' });
ok(r.err === 'notready', 'dvigateli yo‘q o‘yin ochilmaydi', r);
r = await A({ a: 'g31.set', id: 'zanjir', st: 'soon' });
ok(r.ok, 'admin yopdi', r);
r = await api({ a: 'g31.start', stok: st, id: 'zanjir' });
ok(r.err === 'soon', 'yopilgan — boshlanmaydi', r);
r = await A({ a: 'g31.set', id: 'zanjir', st: 'open' });
ok(r.ok, 'qayta ochdi', r);
r = await A({ a: 'news.drafts' });
const d = (r.list || []).find(x => x.kind === 'game');
ok(d && /Malakalash/.test(d.t), 'ochilgan o‘yin — yangilik qoralamasi', r.list);
r = await A({ a: 'news.pub', id: d?.id });
ok(r.ok, 'e’lon qilindi', r);
r = await api({ a: 'news.list', fan: 'jh' });
ok(r.ok && r.list.some(x => /Malakalash/.test(x.t)), 'talabalarga ko‘rinadi', r.list);
r = await A({ a: 'news.drafts' });
ok(!(r.list || []).some(x => x.id === d?.id), 'qoralamadan olib tashlandi');
await A({ a: 'plan.free', gr: 'MEHMON', free: 0 });
console.log(`g31: ${pass} o'tdi, ${fails.length} xato`);
fails.forEach(f => console.log('  ✗ ' + f));
process.exit(fails.length ? 1 : 0);
