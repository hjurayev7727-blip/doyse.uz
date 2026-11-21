// 13.10 (docs/QARORLAR-QUIZ-NURPAY.md 33, 35–37): ustoz beradigan «🎯 Quiz vazifasi» — darslik banki (DQ), mavzular + har mavzudan n ta + muddat.
// Talaba muddatgacha istalgancha yechadi, jurnalga eng yaxshi natija; har savolga vaqt — seminardagi formula (quizSec). kv: qvz_<gr>_<id>, qvr_<id>_<pk>.
import { now, rateOk } from './util.mjs';
import { rng, shuf } from './gameq.mjs';
import { whoAuth } from './premium.mjs';
import { GROUPS, isGroup, quizSec } from './game.mjs';
import { DQ } from './darslik_data.mjs';

const kvRange = async (S, pre) =>
  (
    await S.db
      .prepare('SELECT k, v FROM kv WHERE k >= ? AND k < ?')
      .bind(pre, pre + '￿')
      .all()
  ).results;
const parse = s => {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
};
const TS = new Set(DQ.map(q => q.t));
const items = async (S, gr) =>
  (await kvRange(S, 'qvz_' + gr + '_'))
    .map(r => parse(r.v))
    .filter(Boolean)
    .sort((a, b) => b.c - a.c);
const nameOf = pk =>
  String(pk || '')
    .split(':')
    .slice(2)
    .join(':');

export const ADMIN_QVZ = {
  async 'qvz.new'(S, b) {
    const gr = String(b.gr || '');
    if (!isGroup(gr)) return { err: 'gr' };
    const ts = [...new Set((Array.isArray(b.ts) ? b.ts : []).map(String).filter(t => TS.has(t)))].sort().slice(0, 10);
    if (!ts.length) return { err: 'ts' };
    const n = Math.max(10, Math.min(60, Math.round(Number(b.n) || 10))),
      until = Number(b.until) || 0;
    if (until < now() + 600e3 || until > now() + 31 * 864e5) return { err: 'until' };
    const id = now().toString(36),
      it = { id, gr, ts, n, until, c: now() };
    await S.set('qvz_' + gr + '_' + id, it);
    return { ok: 1, item: it };
  },
  async 'qvz.list'(S, b) {
    // ustoz: vazifalar va natijalar (eng yaxshi, urinishlar)
    const gr = String(b.gr || '');
    if (!isGroup(gr)) return { err: 'gr' };
    const L = (await items(S, gr)).slice(0, 10);
    for (const it of L)
      it.rows = (await kvRange(S, 'qvr_' + it.id + '_'))
        .map(r => ({ pk: r.k.slice(5 + it.id.length), ...parse(r.v) }))
        .map(x => ({ name: nameOf(x.pk), best: x.best, n: x.n, tries: x.tries }))
        .sort((a, c) => c.best - a.best);
    return { ok: 1, list: L };
  },
  async 'qvz.del'(S, b) {
    const gr = String(b.gr || '');
    if (!isGroup(gr)) return { err: 'gr' };
    await S.del('qvz_' + gr + '_' + String(b.id || ''));
    return { ok: 1 };
  },
};

export const PUBLIC_QVZ = {
  async 'qvz.my'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const t = now(),
      L = (await items(S, w.gr)).filter(it => it.until > t - 3 * 864e5).slice(0, 5);
    for (const it of L) {
      const r = await S.get('qvr_' + it.id + '_' + w.pk);
      it.best = r?.best ?? null;
      it.tries = r?.tries || 0;
      it.open = it.until > t ? 1 : 0;
      it.total = it.n * it.ts.length;
    }
    return { ok: 1, list: L };
  },
  async 'qvz.start'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const it = await S.get('qvz_' + w.gr + '_' + String(b.id || ''));
    if (!it) return { err: 'id' };
    if (!rateOk('qz:' + w.pk, 6)) return { err: 'slow' };
    const r = rng('qvz' + w.pk + now());
    const qs = shuf(
      it.ts.flatMap(t =>
        shuf(
          DQ.filter(q => q.t === t),
          r,
        ).slice(0, it.n),
      ),
      r,
    );
    return {
      ok: 1,
      open: it.until > now() ? 1 : 0,
      qs: qs.map(q => {
        const p = shuf([0, 1, 2, 3], r);
        return {
          id: q.id,
          t: q.t,
          q: q.q,
          o: p.map(i => q.o[i]),
          c: p.indexOf(0),
          e: q.e,
          s: '(Manba: ' + q.s + ')',
          sec: quizSec(q),
        };
      }),
    };
  },
  async 'qvz.done'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const it = await S.get('qvz_' + w.gr + '_' + String(b.id || ''));
    if (!it) return { err: 'id' };
    if (it.until < now()) return { ok: 1, late: 1 }; // muddatdan keyin — mashq, jurnalga yozilmaydi
    const n = it.n * it.ts.length,
      ok = Math.max(0, Math.min(n, Math.round(Number(b.ok) || 0))),
      k = 'qvr_' + it.id + '_' + w.pk,
      p = (await S.get(k)) || { best: 0, tries: 0 };
    p.tries++;
    p.n = n;
    const nb = ok > p.best || p.tries === 1;
    if (ok > p.best) p.best = ok;
    p.ts = now();
    await S.set(k, p);
    return { ok: 1, best: p.best, tries: p.tries, nb: nb ? 1 : 0 };
  },
};
