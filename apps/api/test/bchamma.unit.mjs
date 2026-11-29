// 26.11 (DOY-0027 3e): «Hammaga (Doyse + A+)» — Doyse botiga + A+ ga bitta rejalashtirilgan xabar (segment 'doysesiz'), bir marta.
// node --import ./test/_cfstub.mjs test/bchamma.unit.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { Store } from '../src/store.mjs';
import { ADMIN_SHTAB21 } from '../src/shtab21.mjs';
import { sha } from '../src/util.mjs';

const D = new DatabaseSync(':memory:');
D.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
for (const m of ['migrate_v10.sql', 'migrate_v31.sql'])
  try {
    D.exec(readFileSync(new URL('../' + m, import.meta.url), 'utf8'));
  } catch {}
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
const db = { prepare: stmt, batch: async l => Promise.all(l.map(s => s.run())) };
globalThis.fetch = async () => new Response(JSON.stringify({ ok: true, result: {} }));
const S = () => new Store(db, { BOT_TOKEN: '1:x' }, { waitUntil() {} });
let pass = 0;
const bad = [];
const ok = (c, m, x) => (c ? pass++ : bad.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x) : '')));

D.exec(
  `INSERT INTO tg_user (tg, r, st, blocked, name, pk, ts) VALUES (1, 's', 'ok', 0, 'A', 'p1', 1), (2, 's', 'ok', 0, 'B', 'p2', 1)`,
);
const B = { aud: 'hamma', text: 'Salom hammaga', _au: { admin: 1 } };
let r = await ADMIN_SHTAB21['bc.count'](S(), B);
ok(r.ok === 1 && r.n >= 2 && r.ap === 0, "A+ jadvallari yo'q — faqat Doyse soni, xatosiz", r);

D.exec(`CREATE TABLE profiles (id TEXT PRIMARY KEY, telegram_id INTEGER, bot_enabled INTEGER);
  CREATE TABLE broadcasts (id INTEGER PRIMARY KEY AUTOINCREMENT, created_by TEXT, segment TEXT NOT NULL, body TEXT NOT NULL, button_text TEXT, button_path TEXT,
    status TEXT NOT NULL DEFAULT 'draft', total INTEGER NOT NULL DEFAULT 0, sent INTEGER NOT NULL DEFAULT 0, failed INTEGER NOT NULL DEFAULT 0,
    created_at TEXT, tested_at TEXT, started_at TEXT, finished_at TEXT, scheduled_at TEXT, photo_file_id TEXT, lock_until TEXT, deleted_count INTEGER NOT NULL DEFAULT 0);
  INSERT INTO profiles VALUES ('a', 1, 1), ('b', 9, 1), ('c', 10, 0)`);
r = await ADMIN_SHTAB21['bc.count'](S(), B);
ok(r.ap === 1, 'A+ qismi: Doyse botida yo‘q va bot yoqilganlar (1 kishi)', r);
const tested = async t => S().set('bct_' + (await sha(t + '|')), Date.now()); // bc.test belgisi (shtab admini bu yerda yo'q)
await tested(B.text);
await tested('Boshqa');
r = await ADMIN_SHTAB21['bc.send'](S(), B);
ok(r.ok === 1 && r.ap > 0, 'yuborish: A+ ga rejalashtirilgan xabar', r);
const row = D.prepare('SELECT segment, body, status, scheduled_at FROM broadcasts').all();
ok(
  row.length === 1 && row[0].segment === 'doysesiz' && row[0].status === 'scheduled' && row[0].scheduled_at,
  'broadcasts qatori to‘g‘ri',
  row,
);
await new Promise(x => setTimeout(x, 7000)); // rateOk('bc', 6)
r = await ADMIN_SHTAB21['bc.send'](S(), B);
ok(D.prepare('SELECT count(*) n FROM broadcasts').get().n === 1, 'qayta yuborishda A+ ga ikkinchi marta ketmaydi', r);
r = await ADMIN_SHTAB21['bc.send'](S(), { ...B, aud: 'all', text: 'Boshqa' });
ok(D.prepare('SELECT count(*) n FROM broadcasts').get().n === 1, "aud 'all' — A+ ga yozilmaydi", r);

console.log(`bchamma.unit: ${pass} ✓, ${bad.length} ✗`);
for (const m of bad) console.log('  ✗', m);
process.exit(bad.length ? 1 : 0);
