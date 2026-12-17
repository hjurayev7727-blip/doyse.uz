// 17.12 (Sultan): kirish faqat Telegram, muddatsiz eslash, ism-familiya hammadan bir marta.
// node --import ./test/_cfstub.mjs test/kirish1712.unit.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { Store } from '../src/store.mjs';
import { PUBLIC_SAYT, session, who } from '../src/sayt.mjs';
import { PUBLIC_GOOGLE } from '../src/google.mjs';

const D = new DatabaseSync(':memory:');
D.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
function stmt(q) {
  const st = D.prepare(q);
  let a = [];
  const o = {
    bind(...x) {
      a = x;
      return o;
    },
    run: async () => ({ meta: { changes: Number(st.run(...a).changes) } }),
    first: async () => st.get(...a) ?? null,
    all: async () => ({ results: st.all(...a), meta: {} }),
  };
  return o;
}
const db = {
  prepare: stmt,
  batch: async l => {
    const r = [];
    for (const s of l) r.push(await s.all());
    return r;
  },
};
const ENV = { BOT_TOKEN: '1:sinov' },
  S = () => new Store(db, ENV);
let pass = 0;
const bad = [];
const ok = (c, m, x) => (c ? pass++ : bad.push(m + ' ' + JSON.stringify(x ?? '')));

// «Chiqish» bosilmaguncha: sessiya muddati 9 yildan ko'p
const s1 = await session(S(), 701, 'Ali 🔥');
const w1 = await who(S(), s1.token);
ok(w1?.tg === 701 && w1.exp - Date.now() > 9 * 365 * 864e5, 'muddatsiz sessiya', w1);

// Google veb-hisobi (tg < 0) kirgan hisoblanmaydi; Google bilan kirish o'chirilgan
const g = await session(S(), -3000000000000123, 'Gmail');
ok((await who(S(), g.token)) === null, 'Google veb-hisobi sessiyasi yo‘q');
ok((await PUBLIC_GOOGLE['web.login.google'](S(), { cred: 'x' })).err === 'off', 'Google kirish o‘chiq');
ok(!(await PUBLIC_GOOGLE['web.google.cfg'](S())).id, 'Google tugmasi chiqmaydi');
ok(
  (await PUBLIC_SAYT['web.fans'](S(), { token: g.token })).err === 'auth',
  'Google hisobi qayta Telegram bilan kiradi',
);

// ism-familiya (6-karta B): faqat familiyasi yo'q yoki nikdan so'raladi, tasdiqlangach boshqa so'ralmaydi
const s0 = await session(S(), 703, 'Vali Aliyev');
ok((await PUBLIC_SAYT['web.fans'](S(), { token: s0.token })).ism1 === 0, 'to‘liq ism bo‘lsa so‘ralmaydi');
const s2 = await session(S(), 702, 'Super 🔥');
const f1 = await PUBLIC_SAYT['web.fans'](S(), { token: s2.token });
ok(f1.ism1 === 1, 'nik bo‘lsa ism so‘raladi', f1);
const fio = await PUBLIC_SAYT['web.fio'](S(), { token: s2.token, name: 'Aliyev Vali' });
ok(fio.ok, 'ism saqlandi', fio);
const f2 = await PUBLIC_SAYT['web.fans'](S(), { token: s2.token });
ok(f2.ism1 === 0 && f2.name === fio.name, 'qayta so‘ralmaydi, haqiqiy ism ko‘rinadi', f2);

console.log(`kirish1712.unit: ${pass} o'tdi, ${bad.length} yiqildi`);
if (bad.length) {
  console.log(bad.join('\n'));
  process.exit(1);
}
