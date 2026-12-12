// 12.12: A+ → Doyse 2-bosqich ko'prigi (src/aplusko.mjs)
// node --import ./test/_cfstub.mjs test/aplusko.unit.mjs
import { ichki, ichkiKalit, aplusgaUzat, aplusChat } from '../src/aplusko.mjs';

let pass = 0;
const bad = [];
const ok = (c, m) => (c ? pass++ : bad.push(m));

// Doyse → A+ uzatish
const HAM = -1003651189754;
let guruh = '1';
let saqlangan = null;
const uzatildi = [];
const db = {
  prepare(q) {
    let a = [];
    const o = {
      bind(...x) {
        a = x;
        return o;
      },
      async run() {
        if (q.includes('INSERT OR IGNORE') && !saqlangan) saqlangan = a[0];
        return {};
      },
      async first() {
        if (q.includes('ichki_kalit')) return saqlangan ? { value: saqlangan } : null;
        if (q.includes('doyse_guruh')) return guruh ? { value: guruh } : null;
        if (q.includes('group_quiz_polls')) return a[0] === 'aplus-poll' ? { 1: 1 } : null;
        return null;
      },
      async all() {
        return { results: [{ chat_id: -1004487824847 }, { chat_id: HAM }, { chat_id: -1003824613070 }] };
      },
    };
    return o;
  },
};
const env = { BOT_TOKEN: '2:doyse', TG_SECRET: 's', DB: db };
const kalit = await ichkiKalit(env);
ok(kalit.length === 64 && JSON.parse(saqlangan) === kalit, 'kalit bazada yaratildi');
ok((await ichkiKalit(env)) === kalit, 'kalit barqaror');
const tgSorov = [];
globalThis.fetch = async (url, init) => {
  tgSorov.push({ url: String(url), body: init?.body });
  return new Response(JSON.stringify({ ok: true, result: { message_id: 7 } }));
};
const req = (path, h = {}) =>
  new Request('https://ichki' + path, { method: 'POST', headers: h, body: '{"chat_id":-100}' });

ok((await ichki(req('/ichki/tg/sendMessage'), env)).status === 403, 'kalitsiz — 403');
ok((await ichki(req('/ichki/tg/sendMessage', { 'x-ichki': 'yolgon' }), env)).status === 403, 'xato kalit — 403');
ok((await ichki(req('/ichki/tg/setWebhook', { 'x-ichki': kalit }), env)).status === 403, 'setWebhook taqiq');
ok((await ichki(req('/ichki/tg/setMyCommands', { 'x-ichki': kalit }), env)).status === 403, 'setMy* taqiq');
const r = await ichki(req('/ichki/tg/sendPoll', { 'x-ichki': kalit }), env);
ok(r.status === 200 && (await r.json()).ok, 'sendPoll o‘tdi');
ok(tgSorov.at(-1)?.url === 'https://api.telegram.org/bot2:doyse/sendPoll', 'Doyse tokeni bilan');
ok(tgSorov.length === 1, 'taqiqlanganlar Telegramga yetmadi');

ok(aplusChat({ message: { chat: { id: -5 } } }) === -5, 'message chat');
ok(aplusChat({ callback_query: { message: { chat: { id: -6 } } } }) === -6, 'callback chat');
ok(aplusChat({ chat_join_request: { chat: { id: -7 } } }) === -7, 'join chat');
ok(aplusChat({ poll_answer: { poll_id: 'p' } }) === 0, 'poll — chatsiz');

const waits = [];
const ctx = { waitUntil: p => waits.push(p) };
const env2 = {
  ...env,
  APLUS: {
    fetch: async (url, init) => {
      uzatildi.push({ url, kalit: init.headers['x-ichki'], body: JSON.parse(init.body) });
      return new Response('{}');
    },
  },
};
ok(
  await aplusgaUzat({ message: { chat: { id: -1004487824847 }, text: '/dars' } }, env2, ctx, HAM),
  'A+ guruhi uzatildi',
);
ok(!(await aplusgaUzat({ message: { chat: { id: HAM }, text: 'x' } }, env2, ctx, HAM)), 'Hamjamiyat — Doyse o‘zida');
ok(!(await aplusgaUzat({ message: { chat: { id: 42 }, text: 'x' } }, env2, ctx, HAM)), 'shaxsiy — Doyse o‘zida');
ok(await aplusgaUzat({ poll_answer: { poll_id: 'aplus-poll' } }, env2, ctx, HAM), 'A+ so‘rovnoma javobi');
ok(!(await aplusgaUzat({ poll_answer: { poll_id: 'doyse-poll' } }, env2, ctx, HAM)), 'Doyse so‘rovnomasi o‘zida');
ok(await aplusgaUzat({ chat_join_request: { chat: { id: -1003824613070 } } }, env2, ctx, HAM), 'kanalga so‘rov');
await Promise.all(waits);
ok(
  uzatildi.length === 3 && uzatildi.every(u => u.kalit === kalit && u.url === 'https://huquq.doyse.uz/api/bot'),
  'kalit bilan /api/bot ga',
);
ok(
  !(await aplusgaUzat({ message: { chat: { id: -1 } } }, { ...env2, APLUS: undefined }, ctx, HAM)),
  'binding yo‘q — o‘chiq',
);

if (bad.length) {
  console.log('YIQILDI:\n' + bad.join('\n'));
  process.exit(1);
}
console.log('aplusko: ' + pass + ' ta tekshiruv o‘tdi');
