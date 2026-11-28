// 28.11 xavfsizlik auditi (DOY-0030): PBKDF2 parol xeshi, eski xeshdan yangilanish.
// node --import ./test/_cfstub.mjs test/xavf2811.unit.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { sha } from '../src/util.mjs';
import { Store } from '../src/store.mjs';
import { PUBLIC_AUTH } from '../src/auth.mjs';

const D = new DatabaseSync(':memory:');
D.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
const stmt = q => {
  const st = D.prepare(q);
  let a = [];
  const o = {
    bind: (...x) => ((a = x), o),
    run: async () => ({ meta: { changes: Number(st.run(...a).changes) } }),
    first: async () => st.get(...a) ?? null,
    all: async () => ({ results: st.all(...a) }),
  };
  return o;
};
const db = { prepare: stmt, batch: async L => Promise.all(L.map(s => s.all())) };
const S = () => new Store(db, { TG_API: 'http://127.0.0.1:1' }); // pwAdmin: lokal test rejimi
let pass = 0;
const bad = [];
const ok = (c, m) => (c ? pass++ : bad.push(m));
const kv = k => JSON.parse(D.prepare('SELECT v FROM kv WHERE k = ?').get(k)?.v ?? 'null');
const put = (k, v) => D.prepare('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)').run(k, JSON.stringify(v));
async function legacy(pw, s) {
  let h = s + '|' + pw;
  for (let i = 0; i < 300; i++) h = await sha(s + h);
  return h;
}

// eski formatdagi admin va ustoz paroli — kirish ishlaydi va xesh p2$ ga almashadi, g o'zgarmaydi
put('pw', { s: 'aaaa0000bbbb1111', h: await legacy('admin-parol-1', 'aaaa0000bbbb1111'), g: 3 });
put('tch', [
  {
    id: 'T1',
    name: 'Ustoz',
    groups: [],
    on: 1,
    s: 'cccc2222dddd3333',
    h: await legacy('ustoz-parol-1', 'cccc2222dddd3333'),
  },
]);
ok(!(await PUBLIC_AUTH.login(S(), { pw: 'xato-parol', _ip: '1' })).tok, 'xato parol rad etiladi');
ok((await PUBLIC_AUTH.login(S(), { pw: 'admin-parol-1', _ip: '1' })).tok, 'eski admin xeshi bilan kirish');
ok(String(kv('pw').h).startsWith('p2$') && kv('pw').g === 3, 'admin xeshi p2$ ga yangilandi, g saqlandi');
ok((await PUBLIC_AUTH.login(S(), { pw: 'admin-parol-1', _ip: '1' })).tok, 'yangi admin xeshi bilan kirish');
const u = await PUBLIC_AUTH.login(S(), { pw: 'ustoz-parol-1', _ip: '1' });
ok(u.tok && u.name === 'Ustoz', 'eski ustoz xeshi bilan kirish');
ok(String(kv('tch')[0].h).startsWith('p2$'), 'ustoz xeshi p2$ ga yangilandi');
ok(
  (await PUBLIC_AUTH.login(S(), { pw: 'ustoz-parol-1', _ip: '1' })).name === 'Ustoz',
  'yangi ustoz xeshi bilan kirish',
);

console.log(bad.length ? 'YIQILDI:\n' + bad.join('\n') : `xavf2811: ${pass} ta tekshiruv o'tdi`);
process.exit(bad.length ? 1 : 0);
