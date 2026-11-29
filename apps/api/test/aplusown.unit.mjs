// 26.11 3-bosqich «bitta Premium»: A+ ning o'z obunasi shu bazadan Doyse Premium'ni ochadi (premium.mjs aplusOwn/extPrem).
// node --import ./test/_cfstub.mjs test/aplusown.unit.mjs
import { DatabaseSync } from 'node:sqlite';
import { Store } from '../src/store.mjs';
import { extPrem, aplusOwn } from '../src/premium.mjs';
import { withAplusBadges } from '../src/engage.mjs';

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
sub('b', 'doyse', -DAY, 10 * DAY); // Doyse dan kelgan — qaytib ochmasin (aylana)
sub('c', 'payment', -20 * DAY, -DAY); // tugagan
sub('d', 'payment', -DAY, 10 * DAY); // bloklangan profil
D.exec("INSERT INTO groups VALUES (1, 1), (2, 0); INSERT INTO group_members VALUES (1, 'e'), (2, 'c')");

const a = await extPrem(S, 101);
ok(a > Date.now() + 9 * DAY, "A+ to'lovli obuna → Doyse Premium (ends_at)");
ok((await extPrem(S, 101, true)) === 0, 'own=true — A+ obunasi hisoblanmaydi (A+ ga qaytib ketmasin)');
ok((await extPrem(S, 102)) === 0, "source='doyse' obuna ochmaydi");
ok((await extPrem(S, 103)) === 0, 'tugagan obuna va grants_premium=0 guruh ochmaydi');
ok((await extPrem(S, 104)) === 0, 'bloklangan profil ochmaydi');
ok((await extPrem(S, 105)) > Date.now(), "grants_premium guruh a'zosi ochadi");
ok((await extPrem(S, 999)) === 0, "A+ profili yo'q — 0");
ok((await aplusOwn(mk(false).S, 101)) === 0, "A+ jadvallari yo'q baza — xatosiz 0");

// 3d: A+ nishonlari — bir xil yutuq Doyse kodiga (takrorsiz, eng erta sana), faqat A+ dagisi 'ap_<code>' nomi bilan
D.exec(`CREATE TABLE badges (code TEXT PRIMARY KEY, title TEXT, icon TEXT); CREATE TABLE user_badges (user_id TEXT, badge_code TEXT, earned_at TEXT);
  INSERT INTO badges VALUES ('first_test', 'Birinchi qadam', '🎯'), ('week_star', 'Hafta yulduzi', '⭐');
  INSERT INTO user_badges VALUES ('a', 'first_test', '2026-10-01T00:00:00Z'), ('a', 'week_star', '2026-10-05T00:00:00Z')`);
const mb = await withAplusBadges(S, 101, [
  { b: 'first', ts: Date.parse('2026-11-01') },
  { b: 'q100', ts: Date.parse('2026-11-02') },
]);
ok(mb.length === 3, "first takrorlanmaydi, week_star qo'shiladi");
ok(mb.find(x => x.b === 'first').ts === Date.parse('2026-10-01T00:00:00Z'), 'eng erta sana olinadi');
ok(mb.find(x => x.b === 'ap_week_star')?.name === '⭐ Hafta yulduzi', 'faqat A+ nishoni A+ nomi bilan');
ok((await withAplusBadges(mk(false).S, 101, [{ b: 'q100', ts: 1 }])).length === 1, "A+ jadvallari yo'q — o'zgarishsiz");

console.log(`aplusown.unit: ${pass} ✓, ${bad.length} ✗`);
for (const m of bad) console.log('  ✗', m);
process.exit(bad.length ? 1 : 0);
