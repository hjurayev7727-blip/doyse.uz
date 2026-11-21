// 13.10 (docs/QARORLAR-QUIZ-NURPAY.md 13–18): «🕵️ NurPay ishi» — bitta tergov, 15 bob (m01→m15), soddalashtirilgan syujetli o'yin.
// Mazmun: src/nurpay_data.mjs (quiz/darslik/nurpay.mjs). Bob ketma-ket ochiladi (oldingisi tugagach); progress kv np_<pk>: {d:{m01:{ok,n,ts}}}.
// Bepul — kuniga 1 bob (freeUse 'n'), Premium — cheksiz. Seminar bandi: QA dagi 'np…' elementlar (st = mavzu + 'N', src/game.mjs).
import { now, rateOk } from './util.mjs';
import { rng, shuf } from './gameq.mjs';
import { whoAuth } from './premium.mjs';
import { freeUse } from './modes.mjs';
import { NP } from './nurpay_data.mjs';

const pk = w => 'np_' + w.pk;
const chOf = t => NP.ch.find(c => c.t === t);
const nextOf = d => (NP.ch.find(c => !d[c.t]) || NP.ch[NP.ch.length - 1] || {}).t || '';
export const PUBLIC_NP = {
  async 'np.home'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const p = (await S.get(pk(w))) || { d: {} };
    return {
      ok: 1,
      title: NP.title,
      chars: NP.chars,
      next: nextOf(p.d),
      ch: NP.ch.map(c => ({ t: c.t, nom: c.nom, n: c.qs.length, res: p.d[c.t] || null })),
    };
  },
  async 'np.start'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const c = chOf(String(b.mid || ''));
    if (!c) return { err: 'topic' };
    const p = (await S.get(pk(w))) || { d: {} },
      i = NP.ch.indexOf(c);
    if (i > 0 && !p.d[NP.ch[i - 1].t]) return { err: 'lock', next: nextOf(p.d) }; // boblar ketma-ket
    if (!rateOk('np:' + w.pk, 6)) return { err: 'slow' };
    const f = await freeUse(S, w, 'n');
    if (f.err) return f;
    const r = rng('np' + w.pk + now());
    return {
      ok: 1,
      nom: c.nom,
      recap: c.recap,
      intro: c.intro,
      outro: c.outro,
      chars: NP.chars,
      qs: c.qs.map(q => {
        const o = shuf([0, 1, 2, 3], r);
        return {
          id: q.id,
          t: c.t,
          q: q.q,
          o: o.map(j => q.o[j]),
          c: o.indexOf(0),
          e: q.e,
          ...(q.s ? { s: '📚 Manba: ' + q.s } : {}),
        };
      }),
    };
  },
  async 'np.done'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const c = chOf(String(b.mid || ''));
    if (!c) return { err: 'topic' };
    const n = c.qs.length,
      ok = Math.max(0, Math.min(n, Number(b.ok) || 0)),
      p = (await S.get(pk(w))) || { d: {} };
    if (!p.d[c.t] || ok >= p.d[c.t].ok) p.d[c.t] = { ok, n, ts: now() };
    await S.set(pk(w), p);
    return { ok: 1, next: nextOf(p.d), done: Object.keys(p.d).length, total: NP.ch.length };
  },
};
