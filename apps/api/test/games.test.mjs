// Fan o'yinlari (src/games.mjs) testlari: node test/games.test.mjs   (oldindan: sh test/reset.sh; wrangler dev --local --port 8787)
// Har fanning har o'yini: raund tuziladi (kalitsiz), to'g'ri javoblar (kontentdan matn bo'yicha topiladi) → to'liq ball va 3 ⭐, nishon bir marta,
// noto'g'ri javob → 0; Premiumsiz → err premium; raund ikki marta topshirilmaydi; haftalik TOP-10; XP (act) yoziladi.
import { createHmac } from 'node:crypto';
import { FG as FG0 } from '../src/fgames_data.mjs';
import { FO } from '../src/fo.mjs';
const FG = Object.fromEntries(
  Object.keys({ ...FG0, ...FO }).map(f => [
    f,
    {
      ...FG0[f],
      ...(FO[f]
        ? { tasnif: FO[f].tasnif, juft: FO[f].juft, syujet: FO[f].syujet, boron: FO[f].boron, duel: FO[f].duel }
        : {}),
    },
  ]),
);
import { ARENA } from '../src/arena.mjs';
const BASE = 'http://127.0.0.1:8787/api',
  TOKEN = '123456:TEST-token-only-for-local';
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 300) : ''));
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
const I = id => {
  const p = new URLSearchParams({
    auth_date: String(Math.floor(Date.now() / 1000)),
    query_id: 'AAA',
    user: JSON.stringify({ id, first_name: 'T' }),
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
const T = (await api({ a: 'login', pw: 'testparol1' })).tok;
await api({ a: 'dhn.setup', tok: T });
for (const f of ['xoh', 'kh', 'fh', 'mol', 'mul', 'mh']) await api({ a: 'fan.open', tok: T, fan: f, on: 1 });
const ID = 880100000 + Math.floor(Math.random() * 9e4);
let r = await api({ a: 'tg.reg', init: I(ID), gr: '105', name: 'Oyinchi Bobur' });
ok(r.ok, 'ro‘yxat');
// to'g'ri javob — server kontentidan (FG / arena banki) matn bo'yicha
const allQ = Object.values(ARENA).flatMap(a => a.Q),
  allK = Object.values(ARENA).flatMap(a => a.K);
const tasnifC = (fan, src, t) => {
  for (const s of FG[fan][src].sets) {
    const x = s.items.find(y => y.t === t);
    if (x) return x.c;
  }
  return -1;
};
function right(fan, s) {
  switch (s.e) {
    case 'tasnif':
      return s.items.map(x => tasnifC(fan, s.g.k === 'hok' ? 'hok' : s.g.k, x.t));
    case 'swipe':
      return s.items.map(x => (s.g.k === 'hb' ? tasnifC(fan, 'hb', x.t) : allQ.find(q => q.q === x.t).c === 0 ? 1 : 0));
    case 'pair':
      return s.L.map(l => {
        const def =
          s.g.k === 'juft'
            ? FG[fan].juft.flatMap(x => x.pairs).filter(p => p[0] === l && s.R.includes(p[1]))[0][1]
            : s.g.k === 'olim'
              ? FG.dhn.olim.find(o => o.a === l).b
              : ARENA[fan].K.filter(k => k.f === l)
                  .map(k => k.b)
                  .find(b => s.R.includes(b));
        return s.R.indexOf(def);
      }); // shu fan kartochkalari
    case 'xron': {
      const y = t => FG.xoh.xron.find(x => x.ev === t).y;
      return [...s.items.keys()].sort((a, b) => y(s.items[a].t) - y(s.items[b].t));
    }
    case 'bet':
    case 'auction':
      return s.items.map(x => {
        const q = allQ.find(z => z.q === x.q);
        return x.o.indexOf(q.o[q.c || 0]);
      });
    case 'contract':
      return s.items.map(x => {
        const c = FG.fh.shart.find(z => z.title === x.title);
        return x.o.map((o, i) => (c.ok.includes(o) ? i : -1)).filter(i => i >= 0);
      });
    case 'num':
      return s.items.map(x => FG[fan][s.g.k].find(z => z.q === x.q).a);
    case 'mc':
      return s.items.map(x => x.o.indexOf(FG[fan][s.g.k].find(z => z.q === x.q).o[0]));
    case 'kadr': {
      const sc = FG[fan][s.g.k === 'syujet' ? 'syujet' : 'kadr'].find(
        z => z.title === s.title && z.steps.every((st, i) => st.q === s.items[i].q),
      );
      return s.items.map((x, i) => x.o.indexOf(sc.steps[i].o[0]));
    }
  }
}
for (const [gr, fan] of [
  ['XOH', 'xoh'],
  ['KH', 'kh'],
  ['FH', 'fh'],
  ['MH', 'mh'],
  ['MOL', 'mol'],
  ['MUL', 'mul'],
  ['DHN', 'dhn'],
]) {
  r = await api({ a: 'fan.join', init: I(ID), gr });
  const st = r.stok;
  ok(r.ok, fan + ': qo‘shildi', r);
  let h = await api({ a: 'fg.home', stok: st });
  ok(
    h.ok &&
      h.list.length === (fan === 'dhn' ? 5 : fan === 'xoh' ? 8 : FO[fan] ? 9 : 3) &&
      h.prem === 0 &&
      h.list.filter(x => x.sig).length === 1,
    fan + ': o‘yinlar (dhn 5, xoh 8, kh/fh 9, qolgan 3), 1 imzo, Premium yo‘q',
    h,
  );
  let s = await api({ a: 'fg.start', stok: st, g: h.list[0].k });
  ok(s.err === 'premium', fan + ': Premiumsiz — yopiq', s);
  await api({ a: 'plan.free', tok: T, gr, free: 1 });
  h = await api({ a: 'fg.home', stok: st });
  ok(h.prem === 1, fan + ': Premium bilan', h.prem);
  for (const g of h.list) {
    s = await api({ a: 'fg.start', stok: st, g: g.k });
    ok(s.ok && s.rid && !JSON.stringify(s).includes('"key"'), fan + '/' + g.k + ': raund (kalitsiz)', s.err);
    if (!s.ok) continue;
    const ans = right(fan, s);
    ok(ans && ans.every(a => (Array.isArray(a) ? a.length : a >= 0)), fan + '/' + g.k + ': to‘g‘ri javob topildi', ans);
    const d = await api({ a: 'fg.done', stok: st, rid: s.rid, ans, bets: ans.map(() => 1), ms: 9000 });
    ok(
      d.ok && d.score === d.n && d.stars === 3 && d.rank === 1 && d.xp === d.n * 10,
      fan + '/' + g.k + ': to‘liq ball, 3 ⭐',
      { e: s.e, score: d.score, n: d.n, per: d.per, ans, key: d.key },
    );
    ok(d.badge, fan + '/' + g.k + ': nishon (birinchi 3 ⭐)', d.badge);
    const d2 = await api({ a: 'fg.done', stok: st, rid: s.rid, ans });
    ok(d2.err === 'round', fan + '/' + g.k + ': qayta topshirib bo‘lmaydi', d2);
    const s2 = await api({ a: 'fg.start', stok: st, g: g.k }),
      cr = right(fan, s2),
      n2 = cr.length;
    const bad =
      s2.e === 'xron'
        ? cr.slice().reverse()
        : cr.map((a, i) =>
            s2.e === 'contract'
              ? []
              : s2.e === 'num'
                ? a + 1
                : s2.e === 'swipe'
                  ? 1 - a
                  : s2.e === 'tasnif'
                    ? (a + 1) % s2.cats.length
                    : s2.e === 'pair'
                      ? cr[(i + 1) % n2]
                      : s2.e === 'mc'
                        ? (a + 1) % s2.items[i].o.length
                        : (a + 1) % 4,
          );
    const d3 = await api({ a: 'fg.done', stok: st, rid: s2.rid, ans: bad, bets: bad.map(() => 1) });
    ok(
      d3.ok && d3.score === 0 && d3.stars === 0 && !d3.badge,
      fan + '/' + g.k + ': noto‘g‘ri → 0, nishon takrorlanmaydi',
      { score: d3.score, e: s2.e },
    );
  }
  h = await api({ a: 'fg.home', stok: st });
  ok(
    h.list.every(x => x.st === 3 && x.rank === 1),
    fan + ': kartalarda 3 ⭐ va 1-o‘rin',
    h.list,
  );
  const tp = await api({ a: 'fg.top', stok: st, g: h.list[0].k });
  ok(tp.ok && tp.list[0].me === 1, fan + ': TOP-10', tp);
}
const ms = await api({ a: 'me.stats', stok: r.stok });
ok(ms.ok && ms.today > 0, 'XP/kunlik maqsad yozildi', ms.today);
console.log(fails.length ? '✗ ' + fails.length + ' xato:\n' + fails.join('\n') : '');
console.log(`games: ${pass} ✓, ${fails.length} ✗`);
process.exit(fails.length ? 1 : 0);
