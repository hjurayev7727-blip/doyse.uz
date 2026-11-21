// DOYSE v30 (10.10, docs/QARORLAR-FAN-ALMASHTIRISH.md, docs/REJA-KATTA-CHIQARISH.md) testlari: node test/v30.test.mjs
// Oldindan: sh test/reset.sh; wrangler dev --local --test-scheduled --port 8787 (.dev.vars: TG_API=http://127.0.0.1:9911).
// Tekshiriladi: 6 yangi fan (100 savol, 30 karta, bo'sh mavzu yo'q), fan.reg / fan.intro / fan.guest / fan.bell (+ fan.open xabari),
// yangiliklar (news.set → news.list: fan va Premium bo'yicha filtr), arena musobaqa (alohida cid) va duel (o'z fani savollari),
// ulashish (shr.put → GET /api/img → shr.prep savePreparedInlineMessage), do'st −30%, bot: til → ilova (telefonsiz), ingliz tili yo'q.
import http from 'node:http';
import { createHmac } from 'node:crypto';
const BASE = 'http://127.0.0.1:8787/api',
  TOKEN = '123456:TEST-token-only-for-local',
  SECRET = 'local-test-secret';
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 400) : ''));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();

const CALLS = [];
const srv = http.createServer((req, res) => {
  const b = [];
  req.on('data', c => b.push(c));
  req.on('end', () => {
    const method = req.url.split('/').pop();
    let p = {};
    try {
      p = JSON.parse(Buffer.concat(b).toString('utf8'));
    } catch {}
    CALLS.push({ method, p });
    const result =
      method === 'savePreparedInlineMessage' ? { id: 'PREP1', expiration_date: 0 } : { message_id: CALLS.length };
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true, result }));
  });
});
await new Promise(r => srv.listen(9911, '127.0.0.1', r));
let upd = 1;
const hook = body =>
  fetch(BASE + '/tg', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': SECRET },
    body: JSON.stringify({ update_id: upd++, ...body }),
  });
function initData(user, extra = {}) {
  const p = new URLSearchParams({
    auth_date: String(Math.floor(Date.now() / 1000)),
    query_id: 'AAA',
    user: JSON.stringify(user),
    ...extra,
  });
  const dcs = [...p.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([k, v]) => k + '=' + v)
    .join('\n');
  p.set(
    'hash',
    createHmac('sha256', createHmac('sha256', 'WebAppData').update(TOKEN).digest()).update(dcs).digest('hex'),
  );
  return p.toString();
}
const ID0 = 600000 + Math.floor(Math.random() * 80000) * 10,
  I = (id, x) => initData({ id, first_name: 'T' }, x);

const TOK = (await api({ a: 'login', pw: 'testparol1' })).tok;
ok(!!TOK, 'admin login');
await api({ a: 'dhn.setup', tok: TOK });
const G = await api({ a: 'groups.set', tok: TOK, list: ['105', '104', '103', 'MEHMON'] });
ok(G.ok, 'guruhlar', G);
const FANS = ['xoh', 'kh', 'fh', 'mol', 'mul', 'mh'];
for (const f of FANS) {
  const r = await api({ a: 'fan.open', tok: TOK, fan: f, on: 1 });
  ok(r.ok && r.st === 'open', 'fan.open ' + f, r);
}

// 1) reestr: 6 fan × 100 savol, 30 karta; mavzular — faqat savollilari
const reg = await api({ a: 'fan.reg' });
ok(reg.ok && reg.fans.length === 8, 'fan.reg — 8 fan', reg);
for (const f of FANS) {
  const x = reg.fans.find(y => y.id === f);
  ok(
    x && x.st === 'open' && x.q >= 100 && x.k >= 30 && x.m >= 10 && x.gr,
    f + ': ≥100 savol, ≥30 karta, mavzu ≥10 (19.10: 2-yarim kontent)',
    x,
  );
}
ok(reg.fans.find(f => f.id === 'dhn').q === 599, 'DHN 599 (bank v2, 18.10)');

// 2) tanishtiruv savoli: matn (son emas), 4 variant, to'g'ri indeks
for (const f of ['xoh', 'mh', 'fh']) {
  const q = await api({ a: 'fan.intro', fan: f });
  ok(
    q.ok && typeof q.q === 'string' && q.q.length > 15 && q.o.length === 4 && q.c >= 0 && q.c < 4 && q.nq >= 100,
    'fan.intro ' + f,
    q,
  );
}

// 3) talaba: JH 105 → DHN ga qo'shilish → fan.list → almashtirish
const A = ID0 + 1;
let r = await api({ a: 'tg.reg', init: I(A), gr: '105', name: 'Karimov Aziz' });
ok(r.ok && r.fan === 'jh', 'JH ro‘yxat (v31: guruhsiz)', r);
r = await api({ a: 'fan.list', init: I(A) });
ok(
  r.ok && r.my.length === 1 && r.fans.find(f => f.id === 'mh').q === 100 && !r.groups,
  'fan.list: MH hajmi (v31: guruh tanlanmaydi)',
  r,
);
r = await api({ a: 'fan.join', init: I(A), gr: 'MH' });
ok(r.ok && r.gr === 'MH' && r.fan === 'mh' && r.stok, 'MH ga qo‘shildi', r);
const MHST = r.stok;
r = await api({ a: 'fan.use', init: I(A), fan: 'jh' });
ok(r.ok && r.fan === 'jh', 'JH ga qaytdi', r);
const JHST = r.stok;

// 4) musobaqa: arena — alohida cid, klassik; JH — o'zi
r = await api({ a: 'contest.get', stok: MHST });
ok(r.ok && /_mh$/.test(r.cid) && r.fmt === 'klassik', 'MH musobaqasi alohida', r);
r = await api({ a: 'contest.get', stok: JHST });
ok(r.ok && !/_/.test(r.cid), 'JH musobaqasi o‘zgarmagan', r.cid);

// 5) duel: MH talabasi (Premium bilan) — savollar MH bankidan
await api({ a: 'prem.grant', tok: TOK, gr: 'MH', name: 'Karimov Aziz', days: 3 }).catch(() => {});
await api({ a: 'plan.free', tok: TOK, gr: 'MH', free: 1 });
r = await api({ a: 'duel.new', stok: MHST });
ok(r.ok && r.id, 'MH duel yaratildi', r);
if (r.ok) {
  const B = ID0 + 2;
  let x = await api({ a: 'tg.reg', init: I(B), gr: '104', name: 'Toshev Bobur' });
  x = await api({ a: 'duel.join', stok: x.stok, id: r.id });
  ok(x.err === 'fan' && x.fan === 'mh', '11.10: boshqa fan talabasi MH dueliga kira olmaydi', x);
  x = await api({ a: 'fan.join', init: I(B), gr: 'MH' });
  const BST = x.stok;
  x = await api({ a: 'duel.join', stok: BST, id: r.id });
  ok(x.ok && x.me === 'b', 'duel join (MH ga yozilgach)', x);
  await sleep(5300);
  x = await api({ a: 'duel.state', stok: MHST, id: r.id });
  ok(x.ok && x.qs && x.qs.length === 10, 'duel savollari', x);
  const mhQ = new Set((await import('../src/mh_data.mjs')).Q.map(q => q.q));
  ok(x.qs && x.qs.every(q => mhQ.has(q.q)), 'duel — Mehnat huquqi savollari', x.qs && x.qs[0]);
}
await api({ a: 'plan.free', tok: TOK, gr: 'MH', free: 0 });

// 6) Mehmon → guruh
const M = ID0 + 3;
r = await api({ a: 'tg.reg', init: I(M), gr: 'MEHMON', name: 'Sobirov Jasur' });
ok(r.ok && r.gr === 'MEHMON', 'Mehmon ro‘yxat', r);
// v31: Mehmon yo'q — guruhsiz JH talabasi boshqa fanga o'zi qo'shiladi (JH profili saqlanadi)
r = await api({ a: 'fan.guest', init: I(M), gr: 'XOH' });
ok(r.err === 'unknown', 'fan.guest olib tashlangan', r);
r = await api({ a: 'fan.join', init: I(M), fan: 'xoh' });
ok(r.ok && r.gr === 'XOH' && r.fan === 'xoh' && r.stok, 'guruhsiz → XOH fani', r);
r = await api({ a: 'fan.list', init: I(M) });
ok(r.my.length === 2 && r.my[0].fan === 'xoh', 'JH + XOH (oxirgisi birinchi)', r.my);

// 7) «Xabar ber» → fan.open → bot xabari (bir marta)
await api({ a: 'fan.open', tok: TOK, fan: 'fh', on: 0 });
r = await api({ a: 'fan.bell', init: I(A), fan: 'fh' });
ok(r.ok, 'fan.bell', r);
const c0 = CALLS.length;
r = await api({ a: 'fan.open', tok: TOK, fan: 'fh', on: 1 });
ok(r.ok && r.bell === 1, 'fan.open — 1 kishiga xabar', r);
for (let i = 0; i < 20 && !CALLS.slice(c0).some(c => c.method === 'sendMessage' && c.p.chat_id === A); i++)
  await sleep(500); // navbat (outbox) — 10 s gacha
ok(
  CALLS.slice(c0).some(c => c.method === 'sendMessage' && c.p.chat_id === A && /Fuqarolik huquqi/.test(c.p.text || '')),
  'bell xabari keldi',
  CALLS.slice(c0).map(c => c.method),
);
r = await api({ a: 'fan.open', tok: TOK, fan: 'fh', on: 1 });
ok(r.bell === 0, 'qayta — yuborilmaydi', r);

// 8) yangiliklar: fan va Premium filtri
r = await api({
  a: 'news.set',
  tok: TOK,
  list: [
    { id: 'a', t: 'Hammaga', car: 1 },
    { id: 'b', t: 'Faqat MH', fan: 'mh' },
    { id: 'c', t: 'Faqat bepul', free: 1 },
    { id: 'd', t: 'Eski', until: Date.now() - 1000 },
    { id: 'e', t: '' },
  ],
});
ok(r.ok && r.n === 4, 'news.set (bo‘sh sarlavha tashlandi)', r);
r = await api({ a: 'news.list', fan: 'mh', prem: 0 });
ok(
  r.list.map(x => x.id).join() === 'a,b,c',
  'news: MH bepul',
  r.list.map(x => x.id),
);
r = await api({ a: 'news.list', fan: 'jh', prem: 1 });
ok(
  r.list.map(x => x.id).join() === 'a',
  'news: JH premium',
  r.list.map(x => x.id),
);
r = await api({ a: 'news.add', tok: TOK, item: { id: 'z', t: 'Yangi', go: 'pl:aplus' } });
r = await api({ a: 'news.list', fan: 'jh' });
ok(r.list[0].id === 'z', 'news.add tepaga');

// 9) ulashish: rasm → GET → savePreparedInlineMessage (do'st havolasi bilan)
const png = 'data:image/jpeg;base64,' + Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5]).toString('base64');
r = await api({ a: 'shr.put', stok: JHST, img: png });
ok(r.ok && r.id && /\/api\/img\/[a-z0-9]+\.jpg$/.test(r.url), 'shr.put', r);
const img = await fetch(BASE + '/img/' + r.id + '.jpg');
ok(
  img.status === 200 && img.headers.get('content-type') === 'image/jpeg' && (await img.arrayBuffer()).byteLength === 9,
  'GET /api/img',
);
const c1 = CALLS.length;
const p = await api({ a: 'shr.prep', stok: JHST, id: r.id, cap: 'Blits: <b>9/10</b>', btn: '⚡ Men ham' });
ok(p.ok && p.pid === 'PREP1' && /startapp=ref_/.test(p.link), 'shr.prep', p);
const sp = CALLS.slice(c1).find(c => c.method === 'savePreparedInlineMessage');
ok(
  sp &&
    sp.p.user_id === A &&
    sp.p.result.type === 'photo' &&
    /ref_/.test(sp.p.result.reply_markup.inline_keyboard[0][0].url),
  'prepared photo + ref tugma',
  sp && sp.p,
);
r = await api({ a: 'shr.put', stok: JHST, img: 'data:text/html;base64,PGI+' });
ok(r.err === 'img', 'faqat rasm', r);

// 10) do'st taklifi: kelgan do'stga −30% (of_)
const F = ID0 + 4,
  code = A.toString(36);
r = await api({ a: 'tg.reg', init: I(F, { start_param: 'ref_' + code }), gr: '103', name: 'Do‘stov Ali' });
ok(r.ok, 'do‘st ro‘yxat', r);
r = await api({ a: 'mode.home', stok: r.stok });
ok(r.ok && r.offer && r.offer.k === 'ref30' && r.offer.full > r.offer.price, 'do‘stga −30% taklif', r.offer);

// 11) bot: til → ilova (telefonsiz), ingliz tili yo'q
const N = ID0 + 5;
const c2 = CALLS.length;
await hook({
  message: {
    message_id: 1,
    from: { id: N, is_bot: false, first_name: 'N' },
    chat: { id: N, type: 'private' },
    date: 1,
    text: '/start',
  },
});
await sleep(600);
const hello = CALLS.slice(c2).find(
  c => c.method === 'sendMessage' && c.p.chat_id === N && c.p.reply_markup?.inline_keyboard,
);
ok(
  hello && !JSON.stringify(hello.p.reply_markup).includes('l_en'),
  'til tugmalari — ingliz yo‘q',
  hello && hello.p.reply_markup,
);
await hook({
  callback_query: { id: 'q1', from: { id: N }, message: { message_id: 2, chat: { id: N } }, data: 'l_uz' },
});
await sleep(600);
const app = CALLS.slice(c2)
  .filter(c => c.method === 'sendMessage' && c.p.chat_id === N)
  .pop();
ok(
  app &&
    /xush kelibsiz/i.test(app.p.text) &&
    app.p.reply_markup?.inline_keyboard?.[0]?.[0]?.web_app &&
    !/Telefon/i.test(app.p.text),
  'til → ilova tugmasi (telefon so‘ralmaydi)',
  app && app.p,
);

srv.close();
console.log(fails.length ? '✗ ' + fails.length + ' xato:\n' + fails.join('\n') : '');
console.log(`v30: ${pass} ✓, ${fails.length} ✗`);
process.exit(fails.length ? 1 : 0);
