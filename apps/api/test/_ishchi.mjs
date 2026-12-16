// Unit testlar uchun umumiy muhit: haqiqiy worker + xotiradagi baza (seminar.unit.mjs dagi kabi, 16.12).
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { Store } from '../src/store.mjs';
import { session } from '../src/sayt.mjs';

export async function ishchi(qosh = {}) {
  const D = new DatabaseSync(':memory:');
  D.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  D.exec(
    'CREATE TABLE IF NOT EXISTS tg_user (tg INTEGER PRIMARY KEY, r TEXT, lang TEXT, phone TEXT, st TEXT, tmp TEXT, opt TEXT, ts INTEGER, seen INTEGER, blocked INTEGER DEFAULT 0, pk TEXT, gr TEXT, name TEXT)',
  );
  const kut = () => new Promise(r => setTimeout(r, Math.random() * 3)); // parallel yozuvlar haqiqatan aralashsin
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
  const env = { DB: { prepare, batch: async L => L.map(s => s._h()) }, ...qosh };
  globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };
  globalThis.__once38 = globalThis.__chs2911 = globalThis.__ch2911 = 1;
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
  const S = () => new Store(env.DB, env);
  return { D, env, so, S, tok: async (tg, n) => (await session(S(), tg, n)).token };
}
