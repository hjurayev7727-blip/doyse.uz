// Xato → egasiga Telegram (serversiz): node test/xato.unit.mjs
import { DatabaseSync } from 'node:sqlite';
import { xatoTg, tozala } from '../src/xato.mjs';
let pass = 0;
const fails = [];
const ok = (c, m) => (c ? pass++ : fails.push(m));

// D1 o'rnini bosuvchi: node:sqlite ustida prepare().bind().run()
const sq = new DatabaseSync(':memory:');
sq.exec('CREATE TABLE kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
const DB = {
  prepare: q => ({
    bind: (...a) => ({ run: async () => ({ meta: { changes: Number(sq.prepare(q).run(...a).changes) } }) }),
  }),
};
const sent = [];
globalThis.fetch = async (url, init) => {
  sent.push({ url, b: JSON.parse(init.body) });
  return { ok: true };
};
const env = { DB, BOT_TOKEN: '1:x', SAYT_ADMINS: '1912830573, 3', TG_API: 'http://tg' };
const T = 1_800_000_000_000;

ok(await xatoTg(env, 'fetch', 'web.home', new Error('boom'), T), 'birinchi xato yuboriladi');
ok(
  sent.length === 1 && sent[0].b.chat_id === '1912830573' && sent[0].url === 'http://tg/bot1:x/sendMessage',
  'egasiga (SAYT_ADMINS dagi birinchi) boradi',
);
ok(
  /Qayerda: fetch/.test(sent[0].b.text) && /Amal: web\.home/.test(sent[0].b.text) && /Xato: boom/.test(sent[0].b.text),
  'joy, amal, matn bor',
);
ok(
  !(await xatoTg(env, 'fetch', 'web.home', new Error('boom'), T + 59 * 60e3)) && sent.length === 1,
  '1 soat ichida takror yuborilmaydi',
);
ok(await xatoTg(env, 'fetch', 'web.home', new Error('boshqa'), T + 60e3), 'boshqa matn — alohida xato');
ok(await xatoTg(env, 'cron', 'web.home', new Error('boom'), T + 60e3), 'boshqa joy — alohida xato');
ok(
  (await xatoTg(env, 'fetch', 'web.home', new Error('boom'), T + 61 * 60e3)) && sent.length === 4,
  '1 soatdan keyin yana yuboriladi',
);
ok(!(await xatoTg({ ...env, MUTE: '1' }, 'fetch', 'x', new Error('m1'), T)), 'MUTE — jim');
ok(!(await xatoTg({ ...env, BOT_TOKEN: '' }, 'fetch', 'x', new Error('m2'), T)), "BOT_TOKEN yo'q — jim");
ok(!(await xatoTg({ ...env, SAYT_ADMINS: '' }, 'fetch', 'x', new Error('m3'), T)), "egasi yo'q — jim");
ok(sent.length === 4, 'jim holatlarda hech narsa ketmadi');
const t = tozala('user a.b@mail.uz tel +998 90 123-45-67 tok abcdefghijklmnopqrstuvwxyz0123456789AB id 1912830573');
ok(
  !/mail\.uz|123-45|abcdefghij|1912830573/.test(t) && /\[email\].*\[raqam\].*\[kalit\]/.test(t),
  "shaxsiy ma'lumot tozalanadi: " + t,
);
globalThis.fetch = async () => {
  throw new Error('tarmoq');
};
ok((await xatoTg(env, 'fetch', 'y', new Error('m4'), T)) === false, 'Telegram ishlamasa ham xato otmaydi');
ok(Number(sq.prepare("SELECT COUNT(*) n FROM kv WHERE k LIKE 'xt_%'").get().n) >= 4, 'belgilar kv da');
await xatoTg({ ...env, BOT_TOKEN: '1:x' }, 'fetch', 'z', new Error('m5'), T + 3 * 864e5);
ok(
  Number(sq.prepare("SELECT COUNT(*) n FROM kv WHERE k LIKE 'xt_%'").get().n) === 1,
  '1 kundan eski belgilar tozalanadi',
);
console.log(`xato.unit: ${pass} o'tdi, ${fails.length} yiqildi`);
if (fails.length) {
  console.log(fails.join('\n'));
  process.exit(1);
}
