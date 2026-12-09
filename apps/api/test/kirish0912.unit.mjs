// 09.12 (DOY-0043): bir martalik kirish havolasi va tanish odamning formasiz kirishi.
// node --import ./test/_cfstub.mjs test/kirish0912.unit.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { Store } from '../src/store.mjs';
import { PUBLIC_SAYT, webLoginConfirm, webLoginOnce, who } from '../src/sayt.mjs';
import { PUBLIC_TG, signInitData } from '../src/tg.mjs';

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

// bir martalik havola
const start = async o => (await PUBLIC_SAYT['web.login.start'](S(), { _origin: o })).code;
const c1 = await start('https://mini.doyse.uz');
ok((await webLoginOnce(S(), c1, 501, 'Ali')) === '', 'tasdiqsiz havola yo‘q');
await webLoginConfirm(S(), c1, 501, 'Ali', 'ok');
ok((await webLoginOnce(S(), c1, 502, 'Begona')) === '', 'boshqa odamga havola yo‘q');
const url = await webLoginOnce(S(), c1, 501, 'Ali'),
  t = url.split('#wo=')[1];
ok(url.startsWith('https://mini.doyse.uz/#wo='), 'havola', url);
const two = await Promise.all([1, 2].map(() => PUBLIC_SAYT['web.login.once'](S(), { t })));
ok(two.filter(x => x.token).length === 1, 'havola faqat bir marta', two);
ok((await who(S(), two.find(x => x.token)?.token))?.tg === 501, 'sessiya egasi');
const ca = await start('https://admin.doyse.uz');
await webLoginConfirm(S(), ca, 501, 'Ali', 'ok');
ok((await webLoginOnce(S(), ca, 501, 'Ali')) === '', 'adminga bir martalik havola yo‘q');

// formasiz kirish
const auth = async (id, b = {}, st = '') =>
  PUBLIC_TG['tg.auth'](S(), {
    init: await signInitData(ENV.BOT_TOKEN, { id, first_name: 'Vali', last_name: 'Aliyev' }, st),
    ...b,
  });
D.exec(
  "INSERT INTO tg_user (tg, r, lang, st, tmp, ts) VALUES (601, 's', 'uz', 'app', '{}', 1), (602, 's', 'uz', 'app', '{}', 1)",
);
const k = await auth(601);
ok(k.ok && k.name, 'botni boshlagan odam formasiz kiradi', k);
ok(D.prepare('SELECT st, pk FROM tg_user WHERE tg = 601').get().st === 'ok', 'holat ok');
ok((await auth(601)).ok, 'ikkinchi kirish');
ok((await auth(602, { room: 'ABC123' })).err === 'noreg', 'seminar QR — ism so‘raladi');
ok((await auth(603)).err === 'noreg', 'notanish odam — ro‘yxat');

// kirish oynasi 10 daqiqa kutadi (300 ta poll) — IP chegarasi uni to'smasin
const { default: W } = await import('../src/index.mjs');
const call = b =>
  W.fetch(
    new Request('https://doyse.uz/api', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://doyse.uz', 'CF-Connecting-IP': '10.0.0.9' },
      body: JSON.stringify(b),
    }),
    { ...ENV, DB: db },
    { waitUntil() {} },
  ).then(r => r.json());
const st = await call({ a: 'web.login.start' });
let wait = 0;
for (let i = 0; i < 300; i++) wait += (await call({ a: 'web.login.poll', code: st.code, k: st.k })).wait || 0;
ok(wait === 300, '300 ta poll to‘silmaydi', { st, wait });

console.log(bad.length ? 'YIQILDI:\n - ' + bad.join('\n - ') : `kirish0912.unit: ${pass}/${pass} OK`);
process.exit(bad.length ? 1 : 0);
