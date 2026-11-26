// 26.11 3-bosqich «bitta Premium»: A+ ning o'z obunasi shu bazadan DOYSE Premium'ni ochadi (premium.mjs aplusOwn/extPrem).
// node --import ./test/_cfstub.mjs test/aplusown.unit.mjs
import { DatabaseSync } from 'node:sqlite';
import { Store } from '../src/store.mjs';
import { extPrem, aplusOwn } from '../src/premium.mjs';

const mk = withAplus => {
  const D = new DatabaseSync(':memory:');
  D.exec('CREATE TABLE kv (k TEXT PRIMARY KEY, v TEXT, exp INTEGER)');
  if (withAplus)
    D.exec(`CREATE TABLE profiles (id TEXT PRIMARY KEY, telegram_id INTEGER, blocked_at TEXT);
      CREATE TABLE subscriptions (id INTEGER PRIMARY KEY, user_id TEXT, plan TEXT, starts_at TEXT, ends_at TEXT, source TEXT);
      CREATE TABLE groups (id INTEGER PRIMARY KEY, grants_premium INTEGER);
      CREATE TABLE group_members (group_id INTEGER, user_id TEXT);`);
  const stmt = q => {
    const st = D.prepare(q);
    let a = [];
    const o = {
      bind: (...x) => ((a = x), o),
      run: async () => ({ meta: { changes: Number(st.run(...a).changes) } }),
      first: async () => st.get(...a) ?? null,
      all: async () => ({ results: st.all(...a), meta: {} }),
    };
    return o;
  };
  return {
    D,
    S: new Store({ prepare: stmt, batch: async l => Promise.all(l.map(s => s.run())) }, {}, { waitUntil() {} }),
  };
};
let pass = 0;
const bad = [];
const ok = (c, m) => (c ? pass++ : bad.push(m));
const iso = ms => new Date(Date.now() + ms).toISOString(),
  DAY = 864e5;

const { D, S } = mk(true);
D.exec(
  `INSERT INTO profiles VALUES ('a', 101, NULL), ('b', 102, NULL), ('c', 103, NULL), ('d', 104, '2026-11-01'), ('e', 105, NULL)`,
);
const sub = (u, src, from, to) =>
  D.prepare('INSERT INTO subscriptions (user_id, plan, starts_at, ends_at, source) VALUES (?, ?, ?, ?, ?)').run(
    u,
    'oy1',
    iso(from),
    iso(to),
    src,
  );
sub('a', 'payment', -DAY, 10 * DAY);
sub('b', 'doyse', -DAY, 10 * DAY); // DOYSE dan kelgan — qaytib ochmasin (aylana)
sub('c', 'payment', -20 * DAY, -DAY); // tugagan
sub('d', 'payment', -DAY, 10 * DAY); // bloklangan profil
D.exec("INSERT INTO groups VALUES (1, 1), (2, 0); INSERT INTO group_members VALUES (1, 'e'), (2, 'c')");

const a = await extPrem(S, 101);
ok(a > Date.now() + 9 * DAY, "A+ to'lovli obuna → DOYSE Premium (ends_at)");
ok((await extPrem(S, 101, true)) === 0, 'own=true — A+ obunasi hisoblanmaydi (A+ ga qaytib ketmasin)');
ok((await extPrem(S, 102)) === 0, "source='doyse' obuna ochmaydi");
ok((await extPrem(S, 103)) === 0, 'tugagan obuna va grants_premium=0 guruh ochmaydi');
ok((await extPrem(S, 104)) === 0, 'bloklangan profil ochmaydi');
ok((await extPrem(S, 105)) > Date.now(), "grants_premium guruh a'zosi ochadi");
ok((await extPrem(S, 999)) === 0, "A+ profili yo'q — 0");
ok((await aplusOwn(mk(false).S, 101)) === 0, "A+ jadvallari yo'q baza — xatosiz 0");

console.log(`aplusown.unit: ${pass} ✓, ${bad.length} ✗`);
for (const m of bad) console.log('  ✗', m);
process.exit(bad.length ? 1 : 0);
