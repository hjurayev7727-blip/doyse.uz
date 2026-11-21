// tezlik-v6: GROUPS keshi va me.stats (bitta db.batch). Serversiz: node test/tezlik.test.mjs (D1 — node:sqlite xotirada, schema.sql)
import { registerHooks } from 'node:module';
registerHooks({
  resolve: (spec, ctx, next) =>
    spec === 'cloudflare:workers'
      ? { url: 'data:text/javascript,export class DurableObject {}', shortCircuit: true }
      : next(spec, ctx),
});
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
await import('../src/tg.mjs'); // aylanma importlar — Worker'dagi kabi tg.mjs avval
const { loadGroups, GROUPS } = await import('../src/game.mjs');
const { Store } = await import('../src/store.mjs');
const { PUBLIC_HUB } = await import('../src/center.mjs');
const { streakOf, scoreOf } = await import('../src/engage.mjs');
const { sha, dayTK } = await import('../src/util.mjs');
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 400) : ''));

// 1) GROUPS: 60 s ichida D1 qayta o'qilmaydi; force — o'qiydi
let reads = 0;
const G = {
  load: async () => {
    reads++;
  },
  get: async k => (k === 'groups' ? ['105', 'X1'] : null),
};
await loadGroups(G, true);
await loadGroups(G);
await loadGroups(G);
ok(reads === 1 && GROUPS.join() === '105,X1', 'loadGroups — kesh (1 o‘qish; 15.11: MEHMON ro‘yxatda emas)', {
  reads,
  g: GROUPS,
});
await loadGroups(G, true);
ok(reads === 2, 'loadGroups(S, true) — majburiy o‘qish', reads);

// 2) me.stats: soxta D1 (node:sqlite) — borib-kelishlar sanaladi
const sq = new DatabaseSync(':memory:');
sq.exec(fs.readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
let trips = 0;
const exec = (sql, a) => {
  const st = sq.prepare(sql);
  if (st.columns().length) {
    const rows = st.all(...a).map(r => ({ ...r }));
    return { results: rows, meta: { rows_read: rows.length } };
  }
  const r = st.run(...a);
  return { results: [], meta: { changes: Number(r.changes), rows_read: 0 } };
};
const stmt = (sql, a = []) => ({
  bind: (...b) => stmt(sql, b),
  all: async () => (trips++, exec(sql, a)),
  run: async () => (trips++, exec(sql, a)),
  first: async () => (trips++, exec(sql, a).results[0] ?? null),
  _x: () => exec(sql, a),
});
const db = { prepare: sql => stmt(sql), batch: async list => (trips++, list.map(s => s._x())) };
const pk = 'a:105:aliyev vali',
  tok = 'x'.repeat(40),
  d0 = dayTK(),
  d1 = dayTK(Date.now() - 864e5);
sq.exec(`INSERT INTO kv (k, v) VALUES ('sk_${await sha(tok)}', '${JSON.stringify({ tg: 77, pk, gr: '105', name: 'Aliyev Vali', exp: Date.now() + 864e5 })}'),
  ('sx_${pk}', '{"xp":40,"h":[{"d":"${d0}","x":5}]}'), ('kd_${d0}_${pk}', '1');
  INSERT INTO act (pk, day, n, ok) VALUES ('${pk}', '${d0}', 12, 9), ('${pk}', '${d1}', 10, 7);
  INSERT INTO prog (k, ts, json) VALUES ('${pk}', 1, '{"xp":100}');
  INSERT INTO badge (pk, b, ts) VALUES ('${pk}', 'first', 1), ('${pk}', 'day10', 2);
  INSERT INTO ref (pk, by_tg, ts, done) VALUES ('p1', 77, 1, 1), ('p2', 77, 1, 0);`);
sq.exec(`INSERT INTO tg_user (tg, pk, gr, name, r, st) VALUES (77, '${pk}', '105', 'Aliyev Vali', 's', 'ok')`);
sq.exec(`INSERT INTO mem (pk, tg, fan, gr, name) VALUES ('${pk}', 77, 'jh', '105', 'Aliyev Vali')`); // v31: a'zolik
const S = () => new Store(db, { BOT_USERNAME: 'b' });
trips = 0;
const r = await PUBLIC_HUB['me.stats'](S(), { stok: tok });
const t1 = trips;
const s2 = S(),
  st = await streakOf(s2, pk),
  sc = await scoreOf(s2, pk); // eski (ketma-ket) yo'l bilan solishtirish
ok(r.ok && r.streak === st.streak && r.streak === 2 && r.today === 12 && r.best === st.best, 'streak', {
  r: [r.streak, r.today, r.best],
  st,
});
ok(
  r.score === sc.score && r.xp === 100 && r.sx === 40 && r.total === 22 && r.correct === 16,
  'ball (prog + act + sx)',
  { score: r.score, sc },
);
ok(
  r.badges.map(x => x.b).join() === 'first,day10' && r.refs.n === 2 && r.refs.done === 1 && r.kd === 1,
  'nishonlar, referal, kunlik ish',
  { b: r.badges, refs: r.refs, kd: r.kd },
);
ok(
  r.place === 1 && r.gplace === 1 && r.wk === 5 && r.sem.length === 1 && /startapp=ref_/.test(r.ref),
  'o‘rin, hafta prestiji (topWeekCached p ni saqlamaydi — avvalgidek), havola',
  { place: r.place, wk: r.wk, ref: r.ref },
);
ok(t1 <= 5, 'me.stats ≤ 5 borib-kelish (avval ~14)', t1);
trips = 0;
await PUBLIC_HUB['me.stats'](S(), { stok: tok });
ok(trips <= 4, 'me.stats (topWeek keshda) ≤ 4 borib-kelish', trips);

console.log(`tezlik: ${pass} o‘tdi, ${fails.length} xato`);
for (const f of fails) console.log('  ✗ ' + f);
process.exit(fails.length ? 1 : 0);
