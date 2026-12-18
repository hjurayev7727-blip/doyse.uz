// doyse.uz platformasi — to'liq e2e (1–3 bosqich, 30-poll sayqali, admin, AI). Ishga tushirish: sh test/sayt_e2e.sh
// Worker: launch «doyse-sayt-worker» (8827, AI_MOCK, BOT_TOKEN=123456:lokal-sinov, TG_SECRET=loctest, APLUS mock 8829).
// Sinov foydalanuvchilari sayt_e2e.sh da sqlite orqali: 9101 talaba (jh, MEHMON), 9104 talaba-2, 9102 Creator (MEHMON), 9103 admin.
import { webcrypto as crypto } from 'node:crypto';
import { writeFileSync } from 'node:fs';
const W = process.env.W || 'http://127.0.0.1:8827';
let pass = 0,
  fail = 0;
const bad = [];
const ok = (c, name, extra) => {
  if (c) pass++;
  else {
    fail++;
    bad.push(name + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 300) : ''));
  }
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
// IP limiti (index.mjs ipSlow: 10 s oynada 60 ta web.*/pay.*, kirish amallari 10 ta) — test o'zi sekinlashadi, aks holda yarmi «slow» bilan yiqiladi
const OYNA = { n: [], s: [] };
async function sekin(a) {
  if (!/^(web\.|tg\.alogin|pay\.)/.test(a)) return;
  const qattiq = /^(web\.login\.|tg\.alogin|web\.tok|web\.admtok)/.test(a),
    L = OYNA[qattiq ? 's' : 'n'],
    max = qattiq ? 4 : 28; // oyna chegarasida ikki baravar tushmasin — yarim limit
  for (;;) {
    const t = Date.now();
    while (L.length && t - L[0] > 10500) L.shift();
    if (L.length < max) break;
    await sleep(L[0] + 10600 - t);
  }
  L.push(Date.now());
}
const A = async b => {
  await sekin(String(b.a || ''));
  return fetch(W + '/api', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(b),
  }).then(r => r.json());
};
const G = q => fetch(W + '/api?' + q).then(r => r.json());
const cb = (tg, first, data) =>
  fetch(W + '/api/tg', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': 'loctest' },
    body: JSON.stringify({
      update_id: Date.now() + Math.random(),
      callback_query: {
        id: 'q' + tg,
        from: { id: tg, first_name: first, is_bot: false },
        data,
        message: { message_id: 1, chat: { id: tg, type: 'private' } },
      },
    }),
  });
async function login(tg, first) {
  // haqiqiy oqim: sayt kodi → bot webhook ([Tasdiqlash] tugmasi) → poll
  const s = await A({ a: 'web.login.start' });
  ok(s.ok && s.code && s.num >= 100000, 'login.start + tasdiqlash kodi', s);
  const w = await fetch(W + '/api/tg', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': 'loctest' },
    body: JSON.stringify({
      update_id: Date.now(),
      callback_query: {
        id: 'q' + tg,
        from: { id: tg, first_name: first, is_bot: false },
        data: 'wl:' + s.code + ':ok',
        message: { message_id: 1, chat: { id: tg, type: 'private' } },
      },
    }),
  });
  ok(w.status === 200, 'webhook ' + tg, w.status);
  for (let i = 0; i < 10; i++) {
    const p = await A({ a: 'web.login.poll', code: s.code, k: s.k });
    if (p.token) return p.token;
    await sleep(300);
  }
  ok(false, 'login.poll ' + tg);
  return null;
}
const enc = new TextEncoder();
async function hm(key, msg) {
  const k = await crypto.subtle.importKey(
    'raw',
    typeof key === 'string' ? enc.encode(key) : key,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(msg)));
}
async function initData(id, sp) {
  const p = new URLSearchParams();
  p.set('auth_date', String(Math.floor(Date.now() / 1000)));
  p.set('start_param', sp);
  p.set('user', JSON.stringify({ id, first_name: 'E2E' }));
  const dcs = [...p.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([k, v]) => k + '=' + v)
    .join('\n');
  p.set(
    'hash',
    [...(await hm(await hm('WebAppData', '123456:lokal-sinov'), dcs))]
      .map(x => x.toString(16).padStart(2, '0'))
      .join(''),
  );
  return p.toString();
}

// ---------- 1-bosqich: ochiq ma'lumot ----------
const st = await G('action=stats');
ok(st.ok !== undefined || st.n, 'GET stats', st);
const L = await G('action=oyinlar');
ok(L.list?.length > 100, 'GET oyinlar', L.list?.length);
const q1 = L.list.find(x => x.type === 'quiz'),
  g1 = await G('action=oyin&id=' + q1.id);
ok(g1.ok && g1.items?.length >= 6, 'GET oyin quiz');
for (const t of ['tasnif', 'xotira']) {
  const x = L.list.find(y => y.type === t),
    g = await G('action=oyin&id=' + x.id);
  ok(g.ok && (g.items || g.pairs)?.length, 'GET oyin ' + t);
}
ok((await G('action=oyin&id=yoq-xx-quiz')).err, 'GET oyin noto‘g‘ri id');

// ---------- kirish ----------
const S1 = await login(9101, 'Talaba'),
  S2 = await login(9104, 'Ikkinchi'),
  ST = await login(9102, 'Creator'),
  SA = await login(9103, 'Admin');
ok(S1 && S2 && ST && SA, 'to‘rt sessiya');
{
  const s = await A({ a: 'web.login.start' });
  await cb(9104, 'Fishing', 'wl:' + s.code + ':no');
  await sleep(300);
  ok((await A({ a: 'web.login.poll', code: s.code, k: s.k })).err === 'cancel', '[Bekor qilish] — sessiya berilmaydi');
  await cb(9104, 'Fishing', 'wl:' + s.code + ':ok');
  await sleep(300);
  ok(!(await A({ a: 'web.login.poll', code: s.code, k: s.k })).token, 'bekor qilingan so‘rov qayta tasdiqlanmaydi');
}
// 17.11 xavfsizlik (login CSRF): tasdiqlangan kodni sir k siz (begona brauzer, ?wl= havolasi) so'rab sessiya olinmaydi
{
  const s = await A({ a: 'web.login.start' });
  ok(s.k && s.k.length >= 16, 'login.start sir k beradi', s);
  await cb(9105, 'Csrf', 'wl:' + s.code + ':ok');
  await sleep(300);
  const x = await A({ a: 'web.login.poll', code: s.code });
  ok(!x.token && x.err === 'key', 'k siz poll — sessiya yo‘q', x);
  const y = await A({ a: 'web.login.poll', code: s.code, k: s.k.slice(0, -1) + (s.k.endsWith('a') ? 'b' : 'a') });
  ok(!y.token, 'noto‘g‘ri k — sessiya yo‘q', y);
  const z = await A({ a: 'web.login.poll', code: s.code, k: s.k });
  ok(z.token, 'to‘g‘ri k — sessiya beriladi', z);
}
ok((await A({ a: 'web.me', token: S1 })).ok, 'web.me');
ok((await A({ a: 'web.me', token: 'x'.repeat(32) })).err === 'auth', 'soxta sessiya rad');
const fans = await A({ a: 'web.fans', token: S1 });
ok(fans.ok && fans.my?.some(m => m.fan === 'jh'), 'web.fans', fans);
// Q7 (12.12): bitta so'zli ism — bir marta so'raladi; noto'g'ri ism rad, ikkinchi marta 'once'
{
  ok(['name', 'once'].includes((await A({ a: 'web.fio', token: S1, name: 'Ali' })).err), 'web.fio bitta so‘z rad');
  ok((await A({ a: 'web.fio', token: 'x'.repeat(32), name: 'Ali Valiyev' })).err === 'auth', 'web.fio sessiyasiz rad');
}
// 14.11 (8-poll): katalog — malaka talabi fanlari saytda (kurs bilan, bankisizlari «Tez kunda»); Mini App reestri o'zgarmaydi; «ochilganda xabar ber» sayt sessiyasi bilan
{
  const st = await G('action=stats'),
    reg = await A({ a: 'fan.reg' }),
    cat = st.fans.filter(f => !reg.fans.some(x => x.id === f.id));
  const N21 = [
    'dht',
    'hat',
    'hkm',
    'mah',
    'koh',
    'ekh',
    'ih',
    'jph',
    'fph',
    'kos',
    'iph',
    'maj',
    'msi',
    'kih',
    'asm',
    'kjh',
    'rde',
    'yt',
    'shh',
    'xxh',
    'xkr',
  ]; // 14.11: minimal bank bilan ochilgan 21 fan (qolgan 6 tasini prodda admin ochgan — sinov bazasida yopiq bo'lishi mumkin)
  ok(
    st.fans.length >= 29 &&
      st.fans.every(f => f.kurs >= 1 && f.kurs <= 4) &&
      N21.every(id => st.fans.find(f => f.id === id)?.st === 'open') &&
      !cat.length,
    'katalog: 29 fan, hammasida kurs, 21 yangi fan ochiq',
    [st.fans.length, cat.length, N21.filter(id => st.fans.find(f => f.id === id)?.st !== 'open')],
  );
  ok(
    reg.fans.length === st.fans.length &&
      reg.fans.find(f => f.id === 'jh')?.k === 120 &&
      N21.every(id => reg.fans.find(f => f.id === id)?.q >= 30),
    'Mini App reestri: hamma fan, yangilarida ≥ 30 savol, kartochka soni buzilmagan',
    reg.fans.map(f => f.id + ':' + f.q),
  );
  ok(
    (await A({ a: 'fan.bell', init: 'ws:' + S1, fan: 'mah' })).ok === 1 &&
      (await A({ a: 'fan.bell', init: 'ws:' + S1, fan: 'yoq' })).err === 'fan',
    'Tez kunda: xabar berish yoziladi, yo‘q fan rad',
  );
}
// 251–252: ro'yxatsiz kirish — Telegram sessiyasi + bir bosishda fan (web.join)
{
  const SN = await login(9106, 'Yangi');
  {
    const f = await A({ a: 'web.fans', token: SN });
    ok(
      !f.noreg && !f.ob && f.my?.some(m => m.fan === 'jh'),
      'yangi foydalanuvchi: fan tanlash so‘ralmaydi — o‘zi yoziladi; A+ da yo‘q — rol berilmaydi',
      f,
    );
  }
  {
    const SP = await login(9188, 'nik77'),
      f = await A({ a: 'web.fans', token: SP });
    ok(
      !f.noreg && f.my?.length === 1 && f.ob?.b === 'abt' && f.name === 'Aliyev Vali' && f.prem === 1 && f.vip === 0,
      'A+ foydalanuvchisi: so‘roqsiz Abituriyent, A+ ismi va obunasi, fanga o‘zi yozilgan',
      f,
    );
    // 14.11 (8-poll): Premium — arizasiz ustoz studiyasi; Premiumsiz — yo'q
    ok((await A({ a: 'web.ust.prem', token: SN })).err === 'prem', 'Premiumsiz: studiya arizasiz ochilmaydi');
    const p = await A({ a: 'web.ust.prem', token: SP }),
      m = await A({ a: 'web.ust.me', token: SP });
    ok(
      p.ok === 1 &&
        m.ust?.holat === 'ok' &&
        m.ust.prem === 1 &&
        m.ust.ochiq === 0 &&
        m.ust.ism === 'Aliyev Vali' &&
        m.lim?.cls === 2,
      'Premium: bir bosishda ustoz, katalogda yo‘q, cheklov 2 sinf',
      m,
    );
  }
  // 13.11: kunlik mukofot fansiz akkauntga ham — hamyon Telegram akkauntida, fanga yozilganda tanga saqlanadi
  const kg = await A({ a: 'web.kb.get', token: SN });
  ok(kg.ok && kg.n === 1 && !kg.got && kg.bal === 50, 'kunlik mukofot: fansiz — 1-kun, 50 tanga', kg);
  const ko = await A({ a: 'web.kb.olish', token: SN });
  ok(ko.ok && ko.add === 1 && ko.bal === 51, 'kunlik mukofot: olindi (+1)', ko);
  ok((await A({ a: 'web.kb.olish', token: SN })).err === 'got', 'kunlik mukofot: bir kunda 1 marta');
  ok((await A({ a: 'web.kb.olish', token: 'x'.repeat(32) })).err === 'auth', 'kunlik mukofot: soxta sessiya rad');
  ok((await A({ a: 'web.join', token: SN, fan: 'yoq' })).err === 'fan', 'web.join: noma’lum fan rad');
  const j = await A({ a: 'web.join', token: SN, fan: 'jh' });
  ok(j.ok && !!j.stok, 'web.join: bir bosishda fan', j);
  {
    const h = await A({ a: 'v33.home', stok: j.stok });
    ok(h.ok && h.coins === 51, 'kunlik mukofot: fanga yozilgach tanga saqlandi (51)', { coins: h.coins });
  }
  ok(
    (await A({ a: 'web.fans', token: SN })).my?.some(m => m.fan === 'jh'),
    'web.join dan keyin profil fanli',
  );
  // 10.11 (poll): ustoz/admin ham o'quvchi — fanga yoziladi, roli o'zgarmaydi, qayta ro'yxat so'ralmaydi
  const ja = await A({ a: 'web.join', token: SA, fan: 'jh' });
  ok(ja.ok && !!ja.stok, 'web.join: admin ham fanga yoziladi', ja);
  const fa = await A({ a: 'web.fans', token: SA });
  ok(fa.staff === 1 && fa.my?.some(m => m.fan === 'jh') && !fa.noreg, 'admin: staff + fanli, noreg yo‘q', fa);
  ok((await A({ a: 'web.use', token: SA, fan: 'jh' })).stok, 'admin: web.use → stok (noreg emas)');
}
const use = await A({ a: 'web.use', token: S1, fan: 'jh' });
ok(use.stok, 'web.use → stok', use);
const home = await A({ a: 'v33.home', stok: use.stok });
ok(home.ok, 'v33.home (Mini App amali saytdan)', home.err);
ok((await A({ a: 'me.stats', stok: use.stok })).ok, 'me.stats');
ok((await A({ a: 'top', fan: 'jh' })).list !== undefined, 'top');
const wr = await A({ a: 'web.result', token: S1, id: q1.id, n: 10, ok: 7, wq: ['X savol'] });
ok(wr.ok && wr.act === 1, 'web.result + seriya', wr);
// 13.11 O'yinlar v3: kuniga 3 bepul zanjir (Premium — cheksiz), har o'yin natijasi mix-<tur>, Tartibla uchun XOH xronologiyasi
{
  const h0 = await A({ a: 'web.play.home', token: S2 });
  ok(h0.ok, 'web.play.home', h0);
  ok((await A({ a: 'web.play.home', token: 'x' })).err === 'auth', 'web.play: sessiyasiz rad');
  if (h0.prem) ok((await A({ a: 'web.play', token: S2 })).prem === 1, 'web.play: Premium cheksiz');
  else {
    for (let i = 0; i < h0.left; i++) await A({ a: 'web.play', token: S2 });
    const lim = await A({ a: 'web.play', token: S2 });
    ok(lim.err === 'limit' && lim.left === 0, 'web.play: 4-zanjir — limit', lim);
  }
  ok(
    (await A({ a: 'web.result', token: S2, id: 'mix-mole', fan: 'jh', n: 3, ok: 2 })).ok,
    'web.result: mix-mole (yangi o‘yin turi)',
  );
  const od = await A({ a: 'oyin3.ord', fan: 'xoh', t: 'x01' });
  ok(od.ok && od.sets?.[0]?.items?.length >= 3, 'oyin3.ord: XOH xronologiyasi', od);
  ok((await A({ a: 'oyin3.ord', fan: 'jh', t: 'm01' })).sets?.length === 0, 'oyin3.ord: boshqa fan — bo‘sh');
}
// 13.11 (12-poll 12): Mini App (stok) — sayt bilan bitta akkaunt: kunlik limit umumiy, natija va jonli xona stok bilan
{
  const a = await A({ a: 'web.play.home', token: S1 }),
    b = await A({ a: 'web.play.home', stok: use.stok });
  ok(b.ok && b.left === a.left, 'web.play.home: stok = token (bitta akkaunt)', [a, b]);
  const s2 = (await A({ a: 'web.use', token: S2, fan: 'jh' })).stok,
    h2 = await A({ a: 'web.play.home', stok: s2 }); // S2 limiti yuqorida saytda tugatilgan
  ok(h2.ok && (h2.prem || h2.left === 0), 'web.play.home: saytda tugagan limit Mini App’da ham 0', h2);
  ok(
    h2.prem
      ? (await A({ a: 'web.play', stok: s2 })).prem === 1
      : (await A({ a: 'web.play', stok: s2 })).err === 'limit',
    'web.play: Mini App — umumiy kunlik limit',
  );
  ok((await A({ a: 'web.play.home', stok: 'x'.repeat(40) })).err === 'auth', 'web.play: soxta stok rad');
  ok(
    (await A({ a: 'web.result', stok: use.stok, id: 'mix-race', fan: 'jh', n: 4, ok: 3 })).ok,
    'web.result: Mini App (stok)',
  );
  const ml = await A({ a: 'web.live.new', stok: use.stok, gid: q1.id });
  ok(/^\d{6}$/.test(ml.code || ''), 'web.live.new: Mini App (stok) xona ochadi', ml);
  ok((await A({ a: 'web.live.new', stok: 'x'.repeat(40), gid: q1.id })).err === 'auth', 'web.live.new: soxta stok rad');
}
const bi = await A({ a: 'web.login.init', init: 'auth_date=1&user=%7B%22id%22%3A1%7D&hash=00' });
ok(bi.err === 'init', 'soxta initData rad');
const ini = await A({ a: 'web.login.init', init: await initData(9101, 'u_abc') });
ok(ini.token, 'Mini App initData → sessiya', ini);

// ---------- 2-bosqich: A+ (mock) ----------
const ap = await A({ a: 'web.aplus', token: S1, x: 'home' });
ok(ap.ok, 'A+ home', ap);
ok((await A({ a: 'web.aplus', token: S1, x: 'drop.db' })).err === 'action', 'A+ ruxsatsiz amal rad');
const bl = await A({ a: 'web.aplus', token: S1, x: 'blitz.start' });
ok(bl.ok || bl.id || bl.attempt_id, 'A+ blitz', bl);

// ---------- baho, lenta ----------
const r1 = await A({ a: 'web.rate', token: S1, id: q1.id, v: 4 }),
  r2 = await A({ a: 'web.rate', token: S1, id: q1.id, v: 5 });
ok(r1.ok && r2.ok && r2.my === 5, 'baho qayta yoziladi', r2);
ok((await A({ a: 'web.myrate', token: S1, id: q1.id })).v === 5, 'web.myrate');
ok((await A({ a: 'web.rate', token: S1, id: q1.id, v: 9 })).err, 'baho 1–5');
const jn = await G('action=jonli');
ok(jn.ok && Array.isArray(jn.feed), 'GET jonli', jn);

// ---------- kim: limit, Creator, admin ----------
const w1 = await A({ a: 'web.who', token: S1 }),
  wt = await A({ a: 'web.who', token: ST }),
  wa = await A({ a: 'web.who', token: SA });
ok(w1.ok && w1.lim === 1 && !w1.creator && !w1.admin, 'talaba: bepul 1 ta', w1);
ok(wt.creator === 1 && wt.lim === 0, 'Creator: cheksiz', wt);
ok(wa.admin === 1, 'admin bayrog‘i', wa);

// ---------- o'yin yaratish: 12 tur ----------
const SAMPLE = {
  quiz: { items: [1, 2, 3].map(i => ({ q: 'Savol ' + i, o: ['A', 'B', 'C'], c: 1, e: 'izoh', m: '56' })) },
  bosh: { items: [1, 2, 3].map(i => ({ q: 'Gap ___ ' + i, o: ['to‘g‘ri', 'xato'], c: 0 })) },
  gildirak: { items: [1, 2, 3].map(i => ({ q: 'G ' + i, o: ['A', 'B'], c: 0 })) },
  tasnif: { cats: ['X', 'Y'], items: [0, 1, 2, 3].map(i => ({ t: 'karta ' + i, c: i % 2 })) },
  guruh: { cats: ['X', 'Y'], items: [0, 1, 2, 3].map(i => ({ t: 'karta ' + i, c: i % 2 })) },
  tf: { items: [1, 0, 1].map((c, i) => ({ t: 'Tasdiq ' + i, c, e: '' })) },
  tartib: { items: [{ t: 'Bir' }, { t: 'Ikki' }, { t: 'Uch' }] },
  anagram: {
    items: [
      { w: 'jinoyat', h: 'Qilmish' },
      { w: 'jazo', h: 'Chora' },
      { w: 'sud', h: 'Organ' },
    ],
  },
  kross: {
    items: [
      { w: 'jinoyat', h: 'Qilmish' },
      { w: 'jazo', h: 'Chora' },
      { w: 'sud', h: 'Organ' },
      { w: 'aybdor', h: 'Shaxs' },
    ],
  },
  soz: { items: [{ w: 'jinoyat' }, { w: 'jazo' }, { w: 'sud' }, { w: 'aybdor' }] },
  xotira: {
    pairs: [
      ['a', 'b'],
      ['c', 'd'],
      ['e', 'f'],
    ],
  },
  juft: {
    pairs: [
      ['a', 'b'],
      ['c', 'd'],
      ['e', 'f'],
    ],
  },
  // 1-bosqich (09.11): 6 yangi tur
  millioner: { items: [1, 2, 3, 4, 5].map(i => ({ q: 'M ' + i, o: ['A', 'B', 'C', 'D'], c: 2, e: '', m: '17' })) },
  katak: { items: [1, 2, 3, 4, 5, 6].map(i => ({ q: 'K ' + i, o: ['A', 'B'], c: 1 })) },
  quti: { items: [1, 2, 3, 4, 5, 6].map(i => ({ q: 'Kazus ' + i, o: ['A', 'B', 'C'], c: 0 })) },
  bahs: { items: [{ q: 'Munozarali holat', o: ['Ha', 'Yo‘q', 'Bog‘liq'], c: 2, e: 'izoh' }] },
  norma: { items: [{ q: 'Javobgarlik [o‘n olti] yoshdan, [aqli raso] shaxs', o: ['o‘n to‘rt'], e: '', m: '17' }] },
  omad: { items: [{ t: '1-bob' }, { t: '2-bob' }] },
};
const ids = {};
for (const [type, d] of Object.entries(SAMPLE)) {
  const r = await A({ a: 'web.ug.save', token: ST, g: { type, title: 'E2E ' + type, ...d } });
  ok(r.ok, 'save ' + type, r);
  ids[type] = r.id;
}
ok(
  (
    await A({
      a: 'web.ug.save',
      token: ST,
      g: { type: 'bosh', title: 'Yomon', items: [1, 2, 3].map(i => ({ q: 'gapsiz ' + i, o: ['a', 'b'], c: 0 })) },
    })
  ).err === 'items',
  'bosh: ___ shart',
);
ok((await A({ a: 'web.ug.save', token: ST, g: { type: 'zz', title: 'Yomon' } })).err === 'type', 'noma’lum tur rad');
const bad6 = {
  millioner: { items: SAMPLE.millioner.items.slice(0, 4) },
  katak: { items: SAMPLE.katak.items.slice(0, 5) },
  quti: { items: SAMPLE.quti.items.slice(0, 5) },
  bahs: { items: [{ q: 'Holat', o: ['Ha'], c: 0 }] },
  norma: { items: [{ q: 'Qavssiz matn', o: [] }] },
  omad: { items: [{ t: 'yolg‘iz' }] },
};
for (const [type, d] of Object.entries(bad6))
  ok(
    (await A({ a: 'web.ug.save', token: ST, g: { type, title: 'Yomon ' + type, ...d } })).err === 'items',
    type + ': kam element rad',
  );
{
  const g = await A({
    a: 'web.ug.save',
    token: ST,
    g: {
      type: 'millioner',
      title: 'Uzun',
      items: Array.from({ length: 20 }, (_, i) => ({ q: 'U ' + i, o: ['A', 'B'], c: 0 })),
    },
  });
  ok(g.ok && (await A({ a: 'ug.get', id: g.id })).items?.length === 15, 'millioner: 20 → 15 ta saqlanadi', g);
}
{
  const n = await A({ a: 'ug.get', id: ids.norma });
  ok(
    n.ok && n.items[0].q.includes('[o‘n olti]') && n.items[0].s === 'JK 17-modda (lex.uz)',
    'ug.get: norma bo‘sh joylari va manba',
    n.items?.[0],
  );
}
{
  const r = await A({
    a: 'web.ug.save',
    token: ST,
    g: {
      type: 'norma',
      title: 'Yetti joy',
      items: [{ q: [1, 2, 3, 4, 5, 6, 7].map(i => '[s' + i + ']').join(' '), o: [] }],
    },
  });
  ok(r.err === 'items', 'norma: 7 bo‘sh joy rad', r);
}
ok(
  (await A({ a: 'web.ug.save', token: ST, g: { type: 'quiz', title: 'ab', ...SAMPLE.quiz } })).err === 'title',
  'nom ≥3',
);
const gq = await A({ a: 'ug.get', id: ids.quiz });
ok(
  gq.ok && gq.items[0].s === 'JK 56-modda (lex.uz)' && gq.tg === undefined,
  'ug.get: manba, tg yashirin',
  gq.items?.[0],
);
// talaba limiti (117)
const s1a = await A({ a: 'web.ug.save', token: S1, g: { type: 'tf', title: 'Talaba o‘yini', ...SAMPLE.tf } });
const s1b = await A({ a: 'web.ug.save', token: S1, g: { type: 'tf', title: 'Ikkinchi', ...SAMPLE.tf } });
ok(s1a.ok || s1a.err === 'limit', 'talaba 1-o‘yin', s1a);
ok(s1b.err === 'limit' && s1b.prem === 1, 'talaba 2-o‘yin → Premium', s1b);
ok(
  (await A({ a: 'web.ug.save', token: S2, g: { id: ids.quiz, type: 'quiz', title: 'Hack', ...SAMPLE.quiz } })).err ===
    'own',
  'begona o‘yinni tahrirlash rad',
);
ok((await A({ a: 'web.ug.del', token: S2, id: ids.quiz })).err === 'own', 'begona o‘yinni o‘chirish rad');
const mine = await A({ a: 'web.ug.mine', token: ST });
ok(mine.list?.length >= 12, 'web.ug.mine', mine.list?.length);
// rasm
const png =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const im = await A({ a: 'web.ug.img', token: ST, data: png });
ok(im.ok && im.id, 'rasm yuklash', im);
const imr = await fetch(W + '/api/ugm/' + im.id);
ok(imr.status === 200 && imr.headers.get('content-type') === 'image/png', 'GET /api/ugm', imr.status);
ok((await A({ a: 'web.ug.img', token: ST, data: 'data:text/html;base64,PGI+' })).err === 'img', 'rasm: faqat image/*');

// ---------- natija, TOP-10, statistika, shikoyat ----------
await A({ a: 'ug.res', token: S1, id: 'u-' + ids.quiz, n: 3, ok: 2, wq: ['Savol 1'] });
await A({ a: 'ug.res', token: S2, id: 'u-' + ids.quiz, n: 3, ok: 3 });
await A({ a: 'ug.res', id: 'u-' + ids.quiz, n: 3, ok: 1 }); // mehmon
const gq2 = await A({ a: 'ug.get', id: ids.quiz });
ok(gq2.p >= 2 && gq2.top.length === 2 && gq2.top[0].ok === 3, 'TOP-10 va o‘ynalish (mehmon IP cheklovi bilan)', {
  p: gq2.p,
  top: gq2.top,
});
const stt = await A({ a: 'web.ug.stats', token: ST, id: ids.quiz });
ok(stt.ok && stt.rows.length === 2 && stt.rows[0].tg === undefined, 'muallif statistikasi');
ok((await A({ a: 'web.ug.stats', token: S1, id: ids.quiz })).err === 'own', 'begona statistika rad');
const ru = await A({ a: 'web.rate', token: S1, id: 'u-' + ids.quiz, v: 4 });
ok(ru.ok && ru.k === 1, 'Hamjamiyat o‘yiniga baho', ru);
ok((await A({ a: 'ug.report', id: 'u-' + ids.quiz, why: 'Xato javob' })).ok, 'shikoyat');
const rv = await A({ a: 'web.rate', token: S2, id: 'u-' + ids.quiz + '...', v: 5 }),
  rv2 = await A({ a: 'web.rate', token: S2, id: 'u-' + ids.quiz + '..', v: 5 });
ok(rv.ok && rv2.k === rv.k, 'baho: id variantlari bitta baho', { rv, rv2 });

// ---------- katalog + admin (128–132) ----------
ok((await A({ a: 'web.admtok', token: ST })).err === 'noadmin', 'Creator admin tokeni ololmaydi');
// 259: kod yo'q — admin faqat SAYT_ADMINS dagi Telegram ID, sessiya yetadi
const ac = await A({ a: 'web.admtok', token: SA });
ok(!!ac.tok && !ac.need, 'admin: kodsiz token (SAYT_ADMINS)', ac);
ok((await A({ a: 'web.hub', token: 'yoq' })).err === 'auth', 'web.hub: tokensiz rad');
{
  const hb = await A({ a: 'web.hub', token: ST });
  ok(hb.ok && 'hub' in hb, 'web.hub: javob (dev da hub null)', hb);
}
const ak = ac.tok;
// 15.11: admin fan ochsa — fanlar ro'yxati (stats) keshi darhol yangilanadi (kalitda `fanv` versiyasi); brauzer keshi 1 daqiqa
{
  const g = async () => {
    const r = await fetch(W + '/api?action=stats');
    return { cc: r.headers.get('cache-control') || '', j: await r.json() };
  };
  const s0 = await g(),
    st0 = s0.j.fans.find(f => f.id === 'mul')?.st;
  ok(/max-age=60\b/.test(s0.cc) && /s-maxage=3600/.test(s0.cc), 'stats: brauzer 1 daqiqa, edge 1 soat', s0.cc);
  const o = await A({ a: 'fan.open', tok: ak, fan: 'mul', on: st0 === 'open' ? 0 : 1 }),
    s1 = await g(),
    st1 = s1.j.fans.find(f => f.id === 'mul')?.st;
  ok(o.ok && st1 !== st0 && st1 === o.st, 'stats: fan holati o‘zgarsa keshdan eski javob qaytmaydi', [st0, o.st, st1]);
  await A({ a: 'fan.open', tok: ak, fan: 'mul', on: st0 === 'open' ? 1 : 0 });
}
// 10.11: shtab (tg.alogin) ham faqat SAYT_ADMINS ga to'liq token beradi
{
  const own = await A({ a: 'tg.alogin', init: await initData(9103) });
  ok(
    !!own.tok && own.role === 'a' && (await A({ a: 'tch.list', tok: own.tok })).ok,
    'tg.alogin: ro‘yxatdagi admin — to‘liq token',
    own.err,
  );
  const hlp = await A({ a: 'tg.alogin', init: await initData(9107) });
  ok(hlp.err === 'noadmin' && !hlp.tok, 'tg.alogin: ro‘yxatda yo‘q r=t — noadmin', hlp);
  const cr = await A({ a: 'tg.alogin', init: await initData(9102) });
  ok(
    !!cr.tok && cr.role === 't' && (await A({ a: 'tch.list', tok: cr.tok })).err === 'role',
    'tg.alogin: seminarchi ustoz — faqat o‘z guruhlari',
    cr.err,
  );
  ok((await A({ a: 'tg.alogin', init: await initData(9101) })).err === 'noteacher', 'tg.alogin: talaba — noteacher');
  ok(
    (
      await A({
        a: 'tg.alogin',
        init: (await initData(9103)).replace(/hash=(\w)/, (m, c) => 'hash=' + (c === '0' ? '1' : '0')),
      })
    ).err === 'init',
    'tg.alogin: buzilgan imzo — init',
  );
}
ok((await A({ a: 'dev.roles' })).roles?.length >= 1, 'dev.roles (faqat lokal)');
const pubr = await A({
  a: 'web.ug.save',
  token: ST,
  g: { id: ids.kross, type: 'kross', title: 'E2E kross', pub: 1, ...SAMPLE.kross },
});
ok(pubr.st === 'wait', 'katalogga yuborish → navbat', pubr);
const qu = await A({ a: 'ug.queue', tok: ak });
ok(qu.list?.some(x => x.id === ids.kross) && qu.list.every(x => x.tg === undefined), 'admin navbati', qu.list?.length);
ok(
  (await A({ a: 'ug.queue', tok: (await A({ a: 'web.tok', token: ST })).tok })).err === 'role',
  'Creator tokeni admin amalini bajara olmaydi',
);
ok((await A({ a: 'ug.ok', tok: ak, id: ids.kross })).ok, 'tasdiqlash');
const ham = await A({ a: 'ug.cat', tok: ak });
ok(
  ham.list?.some(x => x.id === ids.kross && !x.off),
  'hamjamiyat katalogi (keshsiz, admin ug.cat)',
  ham.list?.length,
);
ok((await G('action=hamjamiyat')).ok, 'GET hamjamiyat (60 s kesh)');
ok((await A({ a: 'ug.feat', tok: ak, id: ids.kross, on: 1 })).ok, 'Tavsiya');
const cat = await A({ a: 'ug.cat', tok: ak });
ok(
  cat.list?.find(x => x.id === ids.kross)?.feat === 1 && cat.list.some(x => x.id === ids.quiz && x.rep),
  'katalog + shikoyat ko‘rinadi',
);
await A({ a: 'web.ug.save', token: ST, g: { id: ids.soz, type: 'soz', title: 'E2E soz', pub: 1, ...SAMPLE.soz } });
ok((await A({ a: 'ug.no', tok: ak, id: ids.soz, why: 'Huquqiy xato' })).ok, 'rad etish');
const mn = (await A({ a: 'web.ug.mine', token: ST })).list.find(x => x.id === ids.soz);
ok(mn?.st === 'no' && mn?.why === 'Huquqiy xato', 'rad sababi studiyada', mn);
ok(
  (await A({ a: 'ug.hide', tok: ak, id: ids.kross, why: 'Shikoyat' })).ok &&
    !(await A({ a: 'ug.cat', tok: ak })).list.some(x => x.id === ids.kross && !x.off),
  'katalogdan yashirish',
);
const sts = await A({ a: 'sayt.stats', tok: ak });
ok(sts.ok && sts.games >= 12 && sts.byType.kross >= 1, 'sayt.stats', sts.err);
const rq = await A({ a: 'tch.reqs', tok: ak });
ok(rq.ok, 'Creator arizalari', rq.err);

// ---------- coin (115): 100-o'ynalish ----------
// talabaning o'yini (agar limit oldin to'lgan bo'lsa — mavjudini topamiz)
const t1g = s1a.ok ? s1a.id : (await A({ a: 'web.ug.mine', token: S1 })).list[0].id;
const pubT = await A({
  a: 'web.ug.save',
  token: S1,
  g: { id: t1g, type: 'tf', title: 'Talaba o‘yini', pub: 1, ...SAMPLE.tf },
});
ok(pubT.ok, 'talaba o‘yini katalogga');
await A({ a: 'ug.ok', tok: ak, id: t1g });
const coins0 = (await A({ a: 'v33.home', stok: use.stok })).coins || 0;
for (let i = 0; i < 100; i++) await A({ a: 'ug.res', id: 'u-' + t1g, n: 3, ok: 1 }); // 100 ta mehmon so'rovi — coin BERMASLIGI kerak (sun'iy oshirish)
await A({ a: 'ug.res', token: S2, id: 'u-' + t1g, n: 3, ok: 2 });
await A({ a: 'ug.res', token: S2, id: 'u-' + t1g, n: 3, ok: 3 }); // bitta o'yinchi qayta o'ynasa ham 1 marta
const coins1 = (await A({ a: 'v33.home', stok: use.stok })).coins || 0,
  mine1 = (await A({ a: 'web.ug.mine', token: S1 })).list.find(x => x.id === t1g);
ok(coins1 === coins0 && !mine1.coins, 'mehmon so‘rovlari coin bermaydi', { coins0, coins1, mine1 });

// ---------- Creator: Sinflar (118–120) ----------
const tok = (await A({ a: 'web.tok', token: ST })).tok;
ok(!!tok, 'web.tok');
ok((await A({ a: 'web.tok', token: S1 })).err === 'noteacher', 'talaba web.tok ololmaydi');
const qn = await A({ a: 'qvz.new', tok, gr: 'MEHMON', ts: ['m01'], n: 10, until: Date.now() + 864e5 });
ok(qn.ok, 'darslik quizi', qn);
ok(
  (await A({ a: 'qvz.new', tok, gr: '101', ts: ['m01'], n: 10, until: Date.now() + 864e5 })).err === 'role',
  'begona guruh rad',
);
for (const a of ['qvz.list', 'hw.list', 'stud.list', 'grp.link', 'att.journal']) {
  const r = await A({ a, tok, gr: 'MEHMON' });
  ok(r.ok, a, r.err);
}
const gtn = await A({ a: 'web.gt.new', token: ST, gr: 'MEHMON', gid: 'u-' + ids.quiz, until: Date.now() + 864e5 });
ok(gtn.ok, 'o‘yin topshirig‘i', gtn);
const gtc = await A({ a: 'web.gt.new', token: ST, gr: 'MEHMON', gid: q1.id, until: Date.now() + 864e5 });
ok(gtc.ok, 'katalog o‘yini topshiriq');
ok(
  (await A({ a: 'web.gt.new', token: ST, gr: '101', gid: q1.id, until: Date.now() + 864e5 })).err === 'role',
  'topshiriq: begona guruh rad',
);
const my = await A({ a: 'web.gt.my', token: S1 });
ok(
  my.list?.some(x => x.id === gtn.id),
  'talaba topshiriqni ko‘radi',
  my,
);
await A({ a: 'ug.res', token: S1, id: 'u-' + ids.quiz, n: 3, ok: 1, wq: ['Savol 2', 'Savol 3'] });
await A({ a: 'web.result', token: S1, id: q1.id, n: 10, ok: 6, wq: ['Q'] });
const gl = await A({ a: 'web.gt.list', token: ST, gr: 'MEHMON' }),
  tk = gl.list?.find(x => x.id === gtn.id);
ok(tk?.rows?.length >= 1 && tk.hard?.length >= 1, 'natija + qiyin savollar', tk);
ok(gl.list?.find(x => x.id === gtc.id)?.rows?.length >= 1, 'katalog topshirig‘i natijasi');
ok((await A({ a: 'web.gt.del', token: ST, gr: 'MEHMON', id: gtc.id })).ok, 'topshiriqni o‘chirish');

// ---------- jonli xona (112) ----------
const lv = await A({ a: 'web.live.new', token: ST, gid: 'u-' + ids.quiz });
ok(lv.ok, 'jonli xona', lv);
ok((await A({ a: 'web.live.new', token: ST, gid: 'u-' + ids.tartib })).err === 'type', 'jonli: faqat savol turlari');
const p1 = await A({ a: 'live.join', code: lv.code, name: 'Ali Valiyev' }),
  p2 = await A({ a: 'live.join', code: lv.code, token: S1 });
ok(p1.ok && p2.ok, 'qo‘shilish (mehmon + kirgan)');
ok((await A({ a: 'live.join', code: lv.code, name: 'A' })).err === 'name', 'ism ≥2');
ok((await A({ a: 'web.live.next', token: S1, code: lv.code })).err === 'own', 'faqat xost boshqaradi');
await A({ a: 'web.live.next', token: ST, code: lv.code });
const s0 = await A({ a: 'live.state', code: lv.code, pid: p1.pid });
ok(s0.ph === 'q' && s0.q && s0.q.c === undefined, 'savol: javob yashirin', s0.q);
await A({ a: 'live.ans', code: lv.code, pid: p1.pid, j: 1 });
await A({ a: 'live.ans', code: lv.code, pid: p2.pid, j: 0 });
ok((await A({ a: 'live.ans', code: lv.code, pid: p1.pid, j: 0 })).dup === 1, 'qayta javob qabul qilinmaydi');
await A({ a: 'web.live.next', token: ST, code: lv.code });
const s1 = await A({ a: 'live.state', code: lv.code, pid: p1.pid });
ok(s1.ph === 'rev' && s1.q.c === 1 && s1.me.s > 0 && s1.board[0].n === 'Ali Valiyev', 'ochish + reyting', s1);
for (let i = 0; i < 6; i++) await A({ a: 'web.live.next', token: ST, code: lv.code });
ok((await A({ a: 'live.state', code: lv.code })).ph === 'end', 'yakun');
// S1/S3/S4 (12.12): bitta dars — bitta PIN (kod qayta ishlatiladi, o'yinchi qoladi); avto rejim; javobdan keyin to'g'ri/xato darhol
{
  const r = await A({ a: 'web.live.new', token: ST, gid: 'u-' + ids.quiz }),
    a = await A({ a: 'live.join', code: r.code, name: 'Bir Pin' });
  const r2 = await A({ a: 'web.live.new', token: ST, gid: 'u-' + ids.quiz, code: r.code });
  ok(r2.ok && r2.code === r.code && r2.qayta === 1, 'S1: kod qayta ishlatildi', r2);
  const s = await A({ a: 'live.state', code: r.code, pid: a.pid });
  ok(s.ph === 'q' && s.auto === 1 && s.me, 'S1: o‘yinchi xonada qoldi, birinchi savol darhol', s);
  const j = await A({ a: 'live.ans', code: r.code, pid: a.pid, j: 1 });
  ok(j.ok && j.right === 1 && j.s > 0, 'S4: to‘g‘ri javob darhol', j);
  const h = await A({ a: 'live.state', code: r.code, host: 1, token: ST });
  ok(h.ph === 'rev' && h.revEnds > 0, 'S3: hamma javob berdi — avtomatik ochildi', h.ph);
  ok(
    (await A({ a: 'web.live.new', token: S1, gid: 'u-' + ids.quiz, code: r.code })).code !== r.code,
    'S1: begona ustoz kodni ololmaydi',
  );
}
// S59 (12.12): robot ustoz + 3 soxta talaba butun darsni o'ynaydi (har relizda): 2 qadam, bitta PIN, ballar yig'iladi
{
  const r = await A({ a: 'web.live.new', token: ST, gid: 'u-' + ids.quiz });
  const T = [];
  for (const n of ['Robot Bir', 'Robot Ikki', 'Robot Uch']) T.push(await A({ a: 'live.join', code: r.code, name: n }));
  ok(
    T.every(x => x.pid),
    'S59: 3 talaba qo‘shildi',
    T,
  );
  const oyna = async () => {
    for (let i = 0; i < 40; i++) {
      const h = await A({ a: 'live.state', code: r.code, host: 1, token: ST });
      if (h.ph === 'end') return h;
      if (h.ph === 'lobby' || h.ph === 'rev') {
        await A({ a: 'web.live.next', token: ST, code: r.code });
        continue;
      }
      // har talaba javob beradi: birinchisi doim to'g'ri (1), qolganlari 0/2
      for (const [k, t] of T.entries()) await A({ a: 'live.ans', code: r.code, pid: t.pid, j: k === 0 ? 1 : k + 1 });
      const h2 = await A({ a: 'live.state', code: r.code, host: 1, token: ST });
      if (h2.ph === 'q') await A({ a: 'web.live.next', token: ST, code: r.code });
    }
    return A({ a: 'live.state', code: r.code, host: 1, token: ST });
  };
  const e1 = await oyna();
  ok(e1.ph === 'end' && (e1.board || []).length === 3, 'S59: 1-qadam oxirigacha o‘ynaldi', {
    ph: e1.ph,
    n: e1.board?.length,
  });
  const r2 = await A({ a: 'web.live.new', token: ST, gid: 'u-' + ids.quiz, code: r.code });
  ok(r2.code === r.code && r2.qayta === 1, 'S59: 2-qadam o‘sha PIN bilan', r2);
  const e2 = await oyna();
  const b0 = (e2.board || []).find(x => /Bir/.test(x.n || x.name || ''));
  ok(
    e2.ph === 'end' && (e2.board || []).length === 3 && (b0?.s ?? b0?.pts ?? b0?.ok ?? 0) > 0,
    'S59: 2-qadam ham tugadi, 3 talaba joyida, ball bor',
    e2.board,
  );
}
// 13.11 4-poll: kuchaytirgich, aniqlik, ilovadan chiqish, yakuniy hisobot
{
  const r = await A({ a: 'web.live.new', token: ST, gid: 'u-' + ids.quiz }),
    a = await A({ a: 'live.join', code: r.code, name: 'Kuch Talaba' }),
    C = { code: r.code, pid: a.pid };
  ok((await A({ a: 'live.pu', ...C, k: 'ff' })).err === 'phase', 'kuchaytirgich: faqat savol paytida');
  await A({ a: 'web.live.next', token: ST, code: r.code });
  const f = await A({ a: 'live.pu', ...C, k: 'ff' });
  ok(f.ok && f.cut.length === 2 && !f.cut.includes(1), '50/50: ikkita xato variant', f);
  ok((await A({ a: 'live.ans', ...C, j: f.cut[0] })).err === 'j', 'olib tashlangan variant qabul qilinmaydi');
  ok((await A({ a: 'live.pu', ...C, k: 'x2' })).err === 'coins', 'mehmon coin bilan ololmaydi');
  await A({ a: 'live.exit', ...C });
  const h = await A({ a: 'live.state', code: r.code, host: 1, token: ST });
  ok(h.board[0].f === 1 && h.board[0].ok === 0, 'xost: ilovadan chiqish belgisi', h.board);
  const m = await A({ a: 'live.state', ...C });
  ok(
    m.me.pu.ff === 0 && m.me.u.cut.length === 2 && m.board === undefined,
    'o‘yinchi: zaxira va yoqilgan kuchaytirgich',
    m.me,
  );
  await A({ a: 'live.ans', ...C, j: 1 });
  for (let i = 0; i < 8; i++) await A({ a: 'web.live.next', token: ST, code: r.code });
  const e = await A({ a: 'live.state', code: r.code, host: 1, token: ST }),
    me = await A({ a: 'live.state', ...C });
  ok(
    e.ph === 'end' && e.rep.rows[0].a[0] === 1 && e.rep.rows[0].f === 1 && e.rep.hard.length && e.board[0].ok === 1,
    'yakuniy hisobot',
    e.rep,
  );
  ok(
    me.rep === undefined && me.mine.length === e.rep.n - 1 && me.mine[0].o,
    'talaba: o‘z xatolari, hisobot yo‘q',
    me.mine,
  );
}
// 12.11: Krossvord (so'z yoziladi, to'g'ri bo'lguncha urinish) va Millioner (ball zinasi) ham jonli
if (ids.kross && ids.millioner) {
  const lk = await A({ a: 'web.live.new', token: ST, gid: 'u-' + ids.kross }),
    pk = await A({ a: 'live.join', code: lk.code, name: 'Kross Talaba' });
  ok(lk.ok && pk.pid, 'jonli krossvord', lk);
  await A({ a: 'web.live.next', token: ST, code: lk.code });
  const k0 = await A({ a: 'live.state', code: lk.code, pid: pk.pid }),
    W0 = SAMPLE.kross.items[0].w;
  ok(
    k0.q.len === W0.replace(/\s+/g, '').length && k0.q.w === undefined && !k0.q.o,
    'krossvord: uzunlik bor, so‘z yashirin',
    k0.q,
  );
  ok(
    (await A({ a: 'live.ans', code: lk.code, pid: pk.pid, w: 'xatoxato' })).no === 1,
    'krossvord: xato so‘z — qayta urinish',
  );
  ok(
    (await A({ a: 'live.ans', code: lk.code, pid: pk.pid, w: ' ' + W0.toLowerCase() + ' ' })).no === undefined,
    'krossvord: registr farq qilmaydi',
  );
  await A({ a: 'web.live.next', token: ST, code: lk.code });
  const k1 = await A({ a: 'live.state', code: lk.code, pid: pk.pid });
  ok(k1.ph === 'rev' && k1.q.w && k1.me.a === 1 && k1.me.s >= 500, 'krossvord: ochildi + ball', k1);
  const lm = await A({ a: 'web.live.new', token: ST, gid: 'u-' + ids.millioner }),
    pm = await A({ a: 'live.join', code: lm.code, name: 'Mil Talaba' });
  await A({ a: 'web.live.next', token: ST, code: lm.code });
  const m0 = await A({ a: 'live.state', code: lm.code, pid: pm.pid });
  ok(lm.ok && m0.q.pts > 0 && m0.q.c === undefined, 'jonli millioner: zina bali, javob yashirin', m0.q);
  await A({ a: 'live.ans', code: lm.code, pid: pm.pid, j: SAMPLE.millioner.items[0].c });
  await A({ a: 'web.live.next', token: ST, code: lm.code });
  ok(
    (await A({ a: 'live.state', code: lm.code, pid: pm.pid })).me.s === m0.q.pts,
    'millioner: to‘g‘ri javob = zina bali',
  );
}

// 13.11 24-poll: zanjir xonasi — bitta kod, bir nechta o'yin ketma-ket; o'yin mijozda, hisob serverda (qoidalar: test/zanjir.unit.mjs)
{
  const CH = [
    { k: 'quiz', n: 2 },
    { k: 'bal', n: 2 },
  ];
  ok(
    (await A({ a: 'web.live.new', token: ST, sets: ['jh-m01'], chain: [{ k: 'yoq', n: 3 }] })).err === 'type',
    'zanjir: noma’lum o‘yin bilan ochilmaydi',
  );
  ok(
    (await A({ a: 'web.live.new', token: ST, sets: ['yoq-m99'], chain: CH })).err === 'type',
    'zanjir: mavzusiz ochilmaydi',
  );
  const z = await A({ a: 'web.live.new', token: ST, sets: ['jh-m01'], chain: CH, teams: 2 });
  ok(z.ok, 'zanjir xonasi (katalog mavzusidan, mashq yaratmasdan)', z);
  const a1 = await A({ a: 'live.join', code: z.code, name: 'Bir Talaba' }),
    a2 = await A({ a: 'live.join', code: z.code, name: 'Ikki Talaba' }),
    st = pid => A({ a: 'live.state', code: z.code, pid });
  ok(
    (await A({ a: 'live.hit', code: z.code, pid: a1.pid, st: 0, ok: 1 })).err === 'phase',
    'zanjir: boshlanmaguncha javob yo‘q',
  );
  const s0 = await st(a1.pid);
  ok(
    s0.mode === 'chain' &&
      s0.ph === 'lobby' &&
      s0.chain.length === 2 &&
      s0.sets[0] === 'jh-m01' &&
      s0.me.t === 0 &&
      (await st(a2.pid)).me.t === 1,
    'zanjir: holat va jamoalar navbat bilan',
    s0,
  );
  await A({ a: 'web.live.next', token: ST, code: z.code });
  const h1 = await A({ a: 'live.hit', code: z.code, pid: a1.pid, st: 0, ok: 1 });
  ok(h1.ok && h1.d === 100 && h1.s === 100, 'zanjir: to‘g‘ri javob = 100', h1);
  ok(
    (await A({ a: 'live.pu', code: z.code, pid: a1.pid, k: 'x2' })).ok &&
      (await A({ a: 'live.hit', code: z.code, pid: a1.pid, st: 0, ok: 1 })).d === 220,
    'zanjir: ikki karra (seriya bilan 110 × 2)',
  );
  ok(
    (await A({ a: 'live.pu', code: z.code, pid: a1.pid, k: 'x2' })).err === 'pu',
    'zanjir: kuchaytirgich zaxirasi tugadi',
  );
  ok(
    (await A({ a: 'live.hit', code: z.code, pid: a2.pid, st: 0, ok: 0, q: 'Qiyin savol?' })).d === 0 &&
      (await A({ a: 'live.hit', code: z.code, pid: a1.pid, st: 1, ok: 1 })).err === 'phase',
    'zanjir: xato = 0; boshqa bosqichga javob rad',
  );
  ok(
    (await A({ a: 'live.ans', code: z.code, pid: a1.pid, j: 0 })).err === 'phase',
    'zanjir xonasida savol-javob amali yo‘q',
  );
  await A({ a: 'live.fin', code: z.code, pid: a1.pid, st: 0 });
  ok((await st(a1.pid)).ph === 'play', 'zanjir: hamma tugatmaguncha bosqich ochiq');
  await A({ a: 'live.fin', code: z.code, pid: a2.pid, st: 0 });
  const g = await st(a1.pid);
  ok(
    g.ph === 'gap' && g.left > 50e3 && g.log[0].k === 'quiz' && g.log[0].w === 'Bir Talaba' && g.me.d === 1,
    'zanjir: hamma tugatdi → 1 daqiqa oraliq reyting, g‘olib yozildi',
    g,
  );
  const late = await A({ a: 'live.join', code: z.code, name: 'Kech Qolgan' });
  await A({ a: 'web.live.next', token: ST, code: z.code });
  const p1 = await st(a1.pid),
    pl = await st(late.pid);
  ok(
    p1.ph === 'play' && p1.st === 1 && p1.me.ss === 0 && p1.me.s === 320 && pl.me.s === 0 && pl.me.t != null,
    'zanjir: kutmasdan keyingi o‘yin; bosqich hisobi nollanadi, umumiy ball qoladi; kech qo‘shilgan 0 dan',
    [p1.me, pl.me],
  );
  await A({ a: 'web.live.next', token: ST, code: z.code });
  const e = await st(a1.pid);
  ok(
    e.ph === 'end' && e.board[0].n === 'Bir Talaba' && e.hard[0].q === 'Qiyin savol?' && e.log.length === 2,
    'zanjir: xost erta yakunlaydi; reyting va eng qiyin savol',
    e,
  );
}
// Mini App (stok) ham zanjir xonasi ochadi: bir nechta mavzu — bitta xonada
{
  const mx = await A({ a: 'web.live.new', stok: use.stok, sets: ['jh-m01', 'jh-m02'], chain: [{ k: 'quiz', n: 3 }] }),
    mj = mx.code && (await A({ a: 'live.join', code: mx.code, name: 'Aralash Talaba' }));
  ok(mj?.title === 'Aralash: 2 mavzu', 'web.live.new: bir nechta mavzu bitta xonada', [mx, mj]);
}
// jonli xona guruhga bog'lanadi (12.11): talaba kodsiz ko'radi, natija guruh jurnaliga — faqat guruh a'zolari
{
  const C15 = [{ k: 'quiz', n: 15 }],
    zn = o => A({ a: 'web.live.new', token: ST, sets: ['jh-m01'], chain: C15, ...o });
  ok((await zn({ gr: '101' })).err === 'role', 'jonli: begona guruhga bog‘lab bo‘lmaydi');
  const lb = await zn({ gr: 'MEHMON' });
  ok(lb.ok, 'jonli: guruhga bog‘langan xona', lb);
  const lp = await A({ a: 'pub', gr: 'MEHMON' });
  ok(lp.cum && typeof lp.cum === 'object', 'jonli xona guruh ligasini (lg_) bosmaydi', lp);
  const mine = await A({ a: 'live.my', token: S1 });
  ok(mine.code === lb.code && mine.gr === 'MEHMON', 'talaba xonani kodsiz ko‘radi', mine);
  const pm = await A({ a: 'live.join', code: lb.code, token: S1 });
  ok(
    (await A({ a: 'live.join', code: lb.code, name: 'Mehmon Odam' })).err === 'member',
    'guruh xonasiga mehmon kirmaydi',
  );
  const pm2 = await A({ a: 'live.join', code: lb.code, token: S1 });
  ok(pm2.pid === pm.pid && pm2.back === 1, 'qayta kirgan o‘z o‘rniga qaytadi', pm2);
  ok((await A({ a: 'v33.home', stok: use.stok })).lv?.code === lb.code, 'Mini App bosh sahifasi: jonli xona kartasi');
  ok(!!(await A({ a: 'live.join', code: lb.code, stok: use.stok })).pid, 'Mini App sessiyasi bilan kirish (ismsiz)'); // o'sha talaba ikkinchi qurilmadan — jurnalda bitta qator
  await A({ a: 'web.live.next', token: ST, code: lb.code });
  ok((await A({ a: 'live.state', code: lb.code, pid: pm.pid })).gr === 'MEHMON', 'holatda guruh bor');
  await A({ a: 'live.hit', code: lb.code, pid: pm.pid, st: 0, ok: 1 });
  await A({ a: 'web.live.next', token: ST, code: lb.code });
  ok(!(await A({ a: 'live.my', token: S1 })).code, 'yakunlangan xona talabaga ko‘rinmaydi');
  ok(!(await A({ a: 'v33.home', stok: use.stok })).lv, 'yakunlangan xona Mini App’da ham yo‘q');
  const jr = await A({ a: 'web.live.jr', token: ST, gr: 'MEHMON' }),
    row = jr.list?.[0];
  ok(
    row?.mode === 'chain' && row.rows.length === 1 && row.rows[0].s === 100 && row.rows[0].b === 7 && row.d,
    'jurnal: faqat guruh a’zosi, ball va 100 ballik baho (1/1 to‘g‘ri, 15 dan 1 savol = 7)',
    jr,
  );
  {
    const J = await A({ a: 'att.journal', tok, gr: 'MEHMON' }),
      ci = (J.dates || []).findIndex(x => x.lv === 'chain'),
      me = (J.rows || []).find(r => r.cells[ci]?.p);
    ok(
      ci >= 0 && me?.cells[ci].s === 7 && me.avg != null,
      'jurnal jadvali: jonli o‘yin alohida ustun, 100 ballik baho',
      {
        ci,
        n: (J.dates || []).length,
        rows: (J.rows || []).slice(0, 4).map(r => r.name + ':' + r.cells.map(c => c.s ?? (c.p ? 'p' : '-')).join(',')),
        ex: (J.extra || []).length,
        g: JSON.stringify(J.guests || '').slice(0, 80),
      },
    );
  }
  // bir guruh — bitta faollik: yangi jonli o'yin eskisini natijasi bilan yopadi
  {
    const x1 = await zn({ gr: 'MEHMON' }),
      p1 = await A({ a: 'live.join', code: x1.code, token: S1 });
    await A({ a: 'web.live.next', token: ST, code: x1.code });
    const x2 = await zn({ gr: 'MEHMON' });
    ok(x2.ok && x2.code !== x1.code, 'ikkinchi xona ochildi', x2);
    ok((await A({ a: 'live.state', code: x1.code, pid: p1.pid })).ph === 'end', 'oldingi xona yopildi');
    ok((await A({ a: 'live.my', token: S1 })).code === x2.code, 'talabaga faqat yangi xona ko‘rinadi');
    await A({ a: 'web.live.next', token: ST, code: x2.code });
    await A({ a: 'web.live.next', token: ST, code: x2.code });
  }
  ok((await A({ a: 'web.live.jr', token: S1, gr: 'MEHMON' })).err === 'noteacher', 'jurnal: talabaga yopiq');
}

// ---------- video (121, 122) ----------
const vs = await A({
  a: 'web.vid.save',
  token: ST,
  key: 'jh-m03',
  yt: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
  qs: [{ at: 5, q: 'S?', o: ['Ha', 'Yo‘q'], c: 0 }],
  pub: 1,
});
ok(vs.ok, 'Creator videosi', vs);
ok(
  (await A({ a: 'web.vid.save', token: S1, key: 'jh-m03', yt: 'aqz-KE-bpKQ' })).err === 'noteacher',
  'talaba video qo‘sha olmaydi',
);
ok(
  (await A({ a: 'web.vid.save', token: ST, key: 'jh-m03', yt: 'https://evil.example/x' })).err === 'yt',
  'faqat YouTube',
);
const vm = await A({ a: 'web.vid.my', token: S1 });
ok(vm.v?.['jh-m03'], 'guruh talabasi videoni ko‘radi', vm);
const vq = await A({ a: 'vid.queue', tok: ak });
ok(
  vq.list?.some(v => v.id === vs.id),
  'video navbatda',
);
ok((await A({ a: 'vid.set', tok: ak, from: vs.id })).ok, 'videoni umumiyga tasdiqlash');
await sleep(61000); // GET video — 60 s edge keshi
ok((await G('action=video')).v?.['jh-m03'], 'GET video (umumiy)');

// ---------- AI (133–137, AI_MOCK) ----------
ok(
  (await A({ a: 'web.ug.ai', token: S1, type: 'quiz', src: 'free', topic: 'Jinoyat ishtirokchiligi turlari' })).err ===
    'prem',
  'AI: oddiy talabaga yopiq',
);
const ai = await A({
  a: 'web.ug.ai',
  token: ST,
  type: 'quiz',
  src: 'text',
  text: 'Jinoyat qonunchiligi faqat Jinoyat kodeksidan iborat. '.repeat(3),
  n: 5,
});
ok(
  ai.ok && ai.items?.length && ai.checks?.['0']?.ok === 1 && ai.checks?.['1']?.ok === 0 && ai.usd > 0,
  'AI: generatsiya + lex.uz tekshiruvi',
  ai,
);
ok(
  (await A({ a: 'web.ug.ai', token: ST, type: 'juft', src: 'bank', topic: 'jh-m01', n: 5 })).err === 'limit',
  'AI: 20 s da bitta so‘rov',
);
await sleep(21000);
const ai2 = await A({ a: 'web.ug.ai', token: ST, type: 'juft', src: 'bank', topic: 'jh-m01', n: 5 });
ok(ai2.ok && ai2.pairs?.length, 'AI: bank mavzusi, juftlash', ai2.err);
await sleep(21000);
ok(
  (await A({ a: 'web.ug.ai', token: ST, type: 'quiz', src: 'bank', topic: 'yoq-mavzu' })).err === 'src',
  'AI: noto‘g‘ri mavzu',
);

// 12.11 28-poll: vazifalar jurnalda ustun, lekin davomat va o'rtachaga kirmaydi
{
  const J = await A({ a: 'att.journal', tok, gr: 'MEHMON' }),
    tk = (J.dates || []).filter(x => x.task),
    core = (J.dates || []).length - tk.length,
    r0 = (J.rows || [])[0];
  ok(
    tk.some(x => x.task === 'quiz') && r0 && r0.total === core && r0.cells.length === J.dates.length,
    'jurnal: vazifa ustuni bor, davomat hisobiga kirmaydi',
    { tk: tk.map(x => x.task), core, total: r0?.total, cells: r0?.cells.length },
  );
}
// 12.11 28-poll: bitta Premium qoidasi — A+ obunasi va VIP sayt ham, Mini App (stok) ham Premium deb biladi; oddiy talaba — yo'q
{
  const SP = await login(9109, 'Aplus'),
    SV = await login(9110, 'Vip');
  ok(
    (await A({ a: 'web.who', token: SP })).prem === 1 &&
      (await A({ a: 'web.who', token: SV })).prem === 1 &&
      (await A({ a: 'web.who', token: S2 })).prem === 0,
    'sayt: A+ va VIP = Premium, oddiy talaba — yo‘q',
  );
  const up = await A({ a: 'web.use', token: SP, fan: 'jh' }),
    uv = await A({ a: 'web.use', token: SV, fan: 'jh' });
  const ip = await A({ a: 'sub.status', stok: up.stok }),
    iv = await A({ a: 'sub.status', stok: uv.stok }),
    i0 = await A({ a: 'sub.status', stok: use.stok });
  ok(
    ip.on === 1 && ip.ext === 1 && iv.on === 1 && iv.ext === 1,
    'Mini App: A+ va VIP ham Premium (ilgari bepul ko‘rinardi)',
    { ip: ip.on, iv: iv.on },
  );
  ok(i0.ext === undefined, 'oddiy talabada tashqi Premium belgisi yo‘q', i0.ext);
  const vb = await A({ a: 'web.vip.buy', token: S2 });
  ok(vb.err !== 'noust', 'VIP: ustoz bo‘lmagan ham buyurtma bera oladi', vb);
}
// 12.11 28-poll: saytda Payme — Premium, VIP, kurs; to'lovdan keyin saytga qaytadi
{
  const dec = u => {
    try {
      // base64 ichida «/» bo'lishi mumkin — domendan keyingi hammasi olinadi (ilgari tasodifan yiqilardi)
      return atob(String(u).replace(/^https?:\/\/[^/]+\//, ''));
    } catch {
      return '';
    }
  };
  const pp = await A({ a: 'pay.new', stok: use.stok, method: 'payme', site: 1 }),
    q1 = dec(pp.url);
  ok(
    pp.ok &&
      /paycom\.uz/.test(pp.url) &&
      q1.includes('ac.order_id=' + pp.id) &&
      q1.includes('/kabinet/tolovlar?paid=' + pp.id),
    'Payme: Premium saytdan, qaytish saytga',
    { id: pp.id, q1, err: pp.err },
  );
  const vp = await A({ a: 'web.vip.buy', token: S2, method: 'payme' }),
    q2 = dec(vp.url);
  ok(vp.ok && vp.id?.startsWith('V') && vp.amount === 49990 && q2.includes('a=4999000'), 'Payme: VIP (talaba ham)', {
    vp,
    q2,
  });
  const kp = await A({ a: 'web.ak.buy', token: S2, kod: 'ai-yurist', daraja: 'asosiy', method: 'payme' });
  ok(
    kp.ok
      ? kp.id.startsWith('K') && dec(kp.url).includes('/#/akademiya/ai-yurist?paid=')
      : ['kurs', 'owned'].includes(kp.err),
    'Payme: kurs (sotuvdagi bo‘lsa — havola)',
    kp,
  );
}
// 12.11 28-poll: bitta umumiy hisob — boshqa fanda ishlangan mashq ham XP va to'g'ri javoblarga qo'shiladi; unvon Bronza–Olmos
{
  const L = (await fetch(W + '/api?action=oyinlar').then(r => r.json())).list || [],
    g = L.find(x => x.fan !== 'jh' && x.type === 'quiz');
  if (!g) ok(false, 'umumiy hisob: jh dan boshqa fan viktorinasi topilmadi');
  else {
    await A({ a: 'web.join', token: S1, fan: g.fan });
    const m0 = await A({ a: 'me.stats', stok: use.stok }),
      r = await A({ a: 'web.result', token: S1, id: g.id, n: 10, ok: 5, wq: [] }),
      m1 = await A({ a: 'me.stats', stok: use.stok });
    ok(
      r.ok && m1.correct === m0.correct + 5 && m1.score > m0.score,
      'umumiy hisob: ' + g.fan + ' dagi 5 to‘g‘ri javob jh profilida ham ko‘rinadi',
      { c0: m0.correct, c1: m1.correct, r },
    );
    ok(['Bronza', 'Kumush', 'Oltin', 'Olmos'].includes(m1.rank?.name), 'unvon — Bronza–Olmos zinasidan', m1.rank);
  }
}
// 12.11 28-poll: ochiq ustoz (ust_9108) — mashq cheksiz, AI oyiga 20 (sinov 19 tasi ishlatilgan holatdan boshlanadi)
{
  const SO = await login(9108, 'Ochiq'),
    w = await A({ a: 'web.who', token: SO });
  ok(w.ust === 1 && w.lim === 0 && !w.creator, 'ochiq ustoz: mashq limiti yo‘q, universitet paneli yo‘q', w);
  const g = { type: 'quiz', ...SAMPLE.quiz },
    a1 = await A({ a: 'web.ug.save', token: SO, g: { ...g, title: 'Ochiq ustoz 1' } }),
    a2 = await A({ a: 'web.ug.save', token: SO, g: { ...g, title: 'Ochiq ustoz 2' } });
  ok(a1.ok && a2.ok, 'ochiq ustoz: ikkinchi mashq ham saqlanadi', a2);
  const q = {
    a: 'web.ug.ai',
    token: SO,
    type: 'quiz',
    src: 'text',
    text: 'Jinoyat qonunchiligi faqat Jinoyat kodeksidan iborat. '.repeat(3),
    n: 5,
  };
  const x1 = await A(q);
  ok(x1.ok, 'ochiq ustoz: AI ochiq (oyning 20-so‘rovi)', x1.err);
  const x2 = await A(q);
  ok(x2.err === 'month' && x2.lim === 20, 'ochiq ustoz: oyiga 20 tadan keyin yopiladi', x2);
  ok((await A({ a: 'web.tok', token: SO })).err === 'noteacher', 'ochiq ustoz universitet paneliga kira olmaydi');
}
// 12.11 (21-qaror): hamma natija serverga, XP bilan — aralash mashq, imtihon simulyatsiyasi, daraja testi; mavzu progressi orqaga qaytmaydi
{
  const sc = async () => (await A({ a: 'me.stats', stok: use.stok })).correct;
  let c = await sc();
  for (const [id, n, k] of [
    ['mix-quiz', 10, 6],
    ['sim', 30, 20],
    ['daraja', 5, 3],
  ]) {
    const r = await A({ a: 'web.result', token: S1, id, fan: 'jh', n, ok: k }),
      c1 = await sc();
    ok(r.ok && r.act === 1 && c1 === c + k, '21-qaror: ' + id + ' natijasi serverga, XP bilan', { r, c, c1 });
    c = c1;
  }
  ok(
    (await A({ a: 'web.result', token: S1, id: 'mix-quiz', fan: 'yoq', n: 10, ok: 5 })).err === 'id',
    '21-qaror: aralash mashq — noma’lum fan rad',
  );
  ok(
    (await A({ a: 'web.result', token: S1, id: 'sim', n: 10, ok: 5 })).err === 'id',
    '21-qaror: simulyatsiya — fansiz rad',
  );
  for (let i = 0; i < 31; i++) await A({ a: 'web.result', token: S1, id: 'mix-tasnif', fan: 'jh', n: 1, ok: 0 }); // 30 talik tarixni to'ldiradi
  const me = await A({ a: 'web.me', token: S1 });
  ok(
    !me.res?.some(x => x.id === q1.id) && me.best?.[q1.id]?.[0] === 10 && me.best[q1.id][1] >= 7,
    '21-qaror: 30 dan eski natija ham mavzu progressida qoladi (wb_)',
    me.best?.[q1.id],
  );
  ok(!me.best?.['mix-tasnif'], '21-qaror: aralash mashq mavzu progressiga yozilmaydi');
}
// 12.11 poll: bitta «Fan imtihoni» — saytda ham Mini App simulyatori (sim.start/sim.finish); javobsiz — «2», nishon va sertifikat yo'q
{
  const s1 = await A({ a: 'sim.start', stok: use.stok });
  ok(
    s1.ok && s1.min === 60 && s1.qs?.length === s1.n && s1.qs.every(q => q.c === undefined),
    'Fan imtihoni: server savollari, to‘g‘ri javob mijozga berilmaydi',
    { n: s1.n, min: s1.min, err: s1.err },
  );
  const f1 = s1.ok ? await A({ a: 'sim.finish', stok: use.stok, ans: s1.qs.map(() => null) }) : {};
  ok(
    f1.ok && f1.grade === 2 && !f1.cert && f1.rev?.length === s1.n,
    'Fan imtihoni: natija serverda, «2» ga sertifikat yo‘q',
    { grade: f1.grade, cert: f1.cert, err: f1.err },
  );
  ok(
    (await A({ a: 'sim.finish', stok: use.stok, ans: [] })).err === 'nosess',
    'Fan imtihoni: yakunlangan imtihon qayta yuborilmaydi',
  );
}
// 12.11 (qaror 26): Akademiya — server progressi, migratsiya, yakuniy test darvozasi, 70%+ sertifikat, ochiq tekshiruv, so'rovlar navbati (9150 — Optimal)
{
  const SK = await login(9150, 'Kurs'),
    Q4 = [0, 0, 0, 0];
  let p = await A({ a: 'web.ak.prog', token: SK, mig: { e2ekurs: { e2d1: { ok: 4, n: 4 }, yoq: { ok: 1, n: 1 } } } });
  ok(p.ok && p.p.e2ekurs?.e2d1?.[0] === 4 && !p.p.e2ekurs.yoq, 'ak: brauzer progressi serverga ko‘chdi', p);
  ok(
    (await A({ a: 'web.ak.final', token: SK, kod: 'e2ekurs', ans: Array(10).fill(0) })).err === 'darslar',
    'ak: darslar tugamaguncha yakuniy yopiq',
  );
  ok(
    (await A({ a: 'web.ak.save', token: SK, kod: 'e2ekurs', dars: 'e2d2', ans: Q4 })).r?.[0] === 4,
    'ak: yopiq dars (Optimal) saqlandi',
  );
  let f = await A({ a: 'web.ak.final', token: SK, kod: 'e2ekurs', ans: [0, 0, 0, 0, 0, 0, 1, 1, 1, 1] });
  ok(f.ok && f.pct === 60 && !f.cert, 'ak: 60% — sertifikatsiz', f);
  f = await A({ a: 'web.ak.final', token: SK, kod: 'e2ekurs', ans: [0, 0, 0, 0, 0, 0, 0, 0, 1, 1] });
  ok(f.ok && f.pct === 80 && /^[A-Z0-9]{10}$/.test(f.cert?.id || ''), 'ak: 80% — sertifikat', f);
  const c = await A({ a: 'ak.cert', id: f.cert?.id });
  ok(
    c.ok && c.kurs === 'E2E kurs' && c.daraja === 'Optimal' && c.pct === 80 && !('tg' in c),
    'ak.cert: ochiq tekshiruv (tg yo‘q)',
    c,
  );
  p = await A({ a: 'web.ak.prog', token: SK });
  ok(p.c?.e2ekurs?.id === f.cert?.id && p.f?.e2ekurs?.pct === 80, 'ak: #/sertifikat ro‘yxati', p);
  ok(
    (await A({ a: 'web.ak.req', token: SK, kod: 'e2ekurs', tur: 'sessiya', matn: 'Sessiya kerak, iltimos' })).err ===
      'daraja',
    'ak: Optimal — shaxsiy sessiya yo‘q',
  );
  const rq = await A({
    a: 'web.ak.req',
    token: SK,
    kod: 'e2ekurs',
    tur: 'tekshiruv',
    matn: 'Topshiriqni tekshirib bering',
  });
  ok(rq.ok && rq.r?.st === 'new', 'ak: ustoz tekshiruvi so‘rovi', rq);
  const L = await A({ a: 'ak.reqs', tok: ac.tok });
  ok(L.ok && L.list.some(x => x.id === rq.r?.id), 'ak: admin navbatda ko‘radi', L);
  ok((await A({ a: 'ak.req.done', tok: ac.tok, tg: 9150, id: rq.r?.id })).ok, 'ak: admin bajarildi');
  // 13.11 12-poll: baho (faqat yakuniy testdan keyin), TOP 10, kutish ro'yxati
  ok((await A({ a: 'web.ak.rate', token: SK, kod: 'e2ekurs', b: 6 })).err === 'args', 'ak.rate: 1–5 dan tashqari rad');
  ok(
    (await A({ a: 'web.ak.rate', token: SK, kod: 'e2ekutish', b: 5 })).err === 'final',
    'ak.rate: yakuniy testsiz rad',
  );
  const rv = await A({ a: 'web.ak.rate', token: SK, kod: 'e2ekurs', b: 5, t: 'Zo‘r kurs' });
  ok(rv.ok && rv.r?.b === 5 && rv.r?.name === 'Kurs', 'ak.rate: baho saqlandi', rv);
  const st = await fetch(W + '/api?action=akst').then(r => r.json());
  ok(
    st.ok && st.top?.e2ekurs?.some(x => x.pct === 80 && x.name === 'Kurs') && !st.r?.e2ekurs,
    'akst: TOP 10 da, 3 tadan kam baho yashirin',
    st,
  );
  ok(
    (await A({ a: 'web.ak.wait', token: SK, kod: 'e2ekurs', on: 1 })).err === 'ochiq',
    'ak.wait: ochiq kursga kutish yo‘q',
  );
  // 13.11 8-poll: VIP obuna — hamma modul ochiq, ustoz tekshiruvi alohida; oddiy akkaunt — faqat 1-modul
  const SV = await login(9151, 'Vip'),
    SO = await login(9152, 'Oddiy');
  const mv = await A({ a: 'web.ak.me', token: SV }),
    mo = await A({ a: 'web.ak.me', token: SO });
  ok(mv.vip === 1 && mv.kurslar?.e2ekurs?.vip === 1 && mv.me?.id === 9151, 'VIP: ak.me kursni ochiq deb beradi', mv);
  ok(mo.vip === 0 && !mo.kurslar?.e2ekurs, 'oddiy: ak.me — kurs yopiq', mo);
  // 14.11 kirish qoidasi (qoida.js): sayt web.fans dagi prem/vip bo'yicha harakatni ochadi yoki tarif oynasini ko'rsatadi
  {
    const fv = await A({ a: 'web.fans', token: SV }),
      fo = await A({ a: 'web.fans', token: SO });
    ok(fv.vip === 1 && fv.prem === 1, 'qoida: VIP — web.fans vip=1 va prem=1 (VIP Premiumni ham ochadi)', fv);
    ok(
      fo.vip === 0 && fo.prem === 0,
      'qoida: bepul — web.fans vip=0, prem=0 (Premium/VIP elementi tarif oynasini ochadi)',
      fo,
    );
  }
  ok(
    (await A({ a: 'web.ak.dars', token: SV, kod: 'e2ekurs', dars: 'e2d2' })).dars?.id === 'e2d2',
    'VIP: 2-modul darsi ochiq',
  );
  ok(
    (await A({ a: 'web.ak.dars', token: SO, kod: 'e2ekurs', dars: 'e2d2' })).err === 'lock',
    'oddiy: 2-modul darsi yopiq',
  );
  ok(
    (await A({ a: 'web.ak.dars', token: SO, kod: 'e2ekurs', dars: 'e2d1' })).dars?.id === 'e2d1',
    'oddiy: 1-modul bepul',
  );
  ok(
    (await A({ a: 'web.ak.save', token: SV, kod: 'e2ekurs', dars: 'e2d2', ans: Q4 })).r?.[0] === 4,
    'VIP: yopiq dars testi saqlandi',
  );
  ok(
    (await A({ a: 'web.ak.req', token: SV, kod: 'e2ekurs', tur: 'tekshiruv', matn: 'Topshiriqni tekshirib bering' }))
      .err === 'daraja',
    'VIP: ustoz tekshiruvi alohida (Optimal)',
  );
  let wt = await A({ a: 'web.ak.wait', token: SK, kod: 'e2ekutish', on: 1 });
  ok(wt.ok && wt.wl?.includes('e2ekutish'), 'ak.wait: ro‘yxatga qo‘shildi', wt);
  ok((await A({ a: 'web.ak.me', token: SK })).wl?.includes('e2ekutish'), 'ak.me: kutish ro‘yxati');
  wt = await A({ a: 'web.ak.wait', token: SK, kod: 'e2ekutish', on: 0 });
  ok(wt.ok && !wt.wl?.includes('e2ekutish'), 'ak.wait: olib tashlandi', wt);
}
// 12.11 (qaror 27): nishonlar serverda — me.stats 11 ta nishon va hisobdan kelib chiqqanlari (javob bor → «Birinchi javob»)
{
  const m = await A({ a: 'me.stats', stok: use.stok });
  ok(
    m.ok && Object.keys(m.allBadges || {}).length >= 11 && (!m.total || m.badges.some(x => x.b === 'first')),
    'nishonlar: me.stats',
    m.badges,
  );
}
// 12.11 (11-qaror): sinf/guruhga qo'shilishda to'liq ism-familiya bir marta; ro'yxatga mos kelmasa — ustozga so'rov
{
  const SL = await login(9140, 'Laqab'),
    j0 = await A({ a: 'web.cls.join', token: SL, kod: 'e2ek40' });
  ok(j0.err === 'fio' && j0.name, 'sinfga qo‘shilish: ism-familiya so‘raladi', j0);
  ok((await A({ a: 'web.cls.join', token: SL, kod: 'e2ek40', name: 'Laqab' })).err === 'name', 'bitta so‘z — rad');
  const j1 = await A({ a: 'web.cls.join', token: SL, kod: 'e2ek40', name: 'laqabov aziz' });
  ok(j1.ok && j1.id === 'e2ecls40', 'to‘liq ism bilan qo‘shildi', j1);
  const SO = await login(9108, 'Ochiq'),
    mb = await A({ a: 'web.cls.members', token: SO, id: 'e2ecls40' });
  // 16.11 audit: ustozga talabaning Telegram ID si emas, sinf ichidagi tartib raqami (n) qaytadi
  ok(
    mb.list?.some(x => x.n > 0 && !('tg' in x) && x.name === 'Laqabov Aziz'),
    'ustoz jurnalida tasdiqlangan ism (tg siz, n bilan)',
    mb.list,
  );
  const f = await A({ a: 'web.fans', token: SL });
  ok(f.fio === 1 && f.name === 'Laqabov Aziz', 'Profil: ism yangilandi, bir martalik tuzatish ishlatilgan', f);
  ok(
    (await A({ a: 'me.rename', init: 'ws:' + SL, name: 'Boshqa Ism' })).err === 'once',
    'sayt Profili: ikkinchi o‘zgartirish — yo‘q',
  );
  // 19-qaror: bitta hamyon — ikki fan profilining eski coinlari (50 + 70) bir marta qo'shiladi, ikkala fandan bir xil
  const ua = await A({ a: 'web.use', token: SL, fan: 'jh' }),
    ub = await A({ a: 'web.use', token: SL, fan: 'dhn' });
  const [ha, hb] = await Promise.all([A({ a: 'v33.home', stok: ua.stok }), A({ a: 'v33.home', stok: ub.stok })]);
  ok(
    ha.coins === 120 && hb.coins === 120 && ha.inv?.fz === 1 && hb.inv?.h5 === 2,
    'bitta hamyon: 50 + 70 = 120 coin, inventar yig‘ildi (ikki fan bir vaqtda)',
    { a: ha.coins, b: hb.coins, ia: ha.inv, ib: hb.inv },
  );
  ok((await A({ a: 'v33.home', stok: ub.stok })).coins === 120, 'qayta kirish coin qo‘shmaydi');
  // Mini App havolasi: ism so'raladi, ro'yxatda yo'q ism — ustozga so'rov (begona qatorga yopishmaydi)
  const L = await A({ a: 'grp.link', tok: ak, gr: '105' }),
    i2 = await initData(9142, '');
  const t0 = await A({ a: 'tg.join', init: i2, code: L.code });
  ok(t0.err === 'fio', 'Mini App havolasi: ism-familiya so‘raladi', t0);
  const t1 = await A({ a: 'tg.join', init: i2, code: L.code, name: 'Royxatsiz Talaba' });
  ok(t1.ok && t1.pending?.gr === '105' && !t1.sgr, 'ro‘yxatda yo‘q — so‘rov, hozircha guruhsiz', t1);
  const ml = await A({ a: 'mem.list', tok: ak, gr: '105' });
  ok(
    ml.jreq?.some(x => x.name === 'Royxatsiz Talaba'),
    'ustoz panelida so‘rov tasdiqlangan ism bilan',
    ml.jreq,
  );
  ok((await A({ a: 'tg.join', init: i2, code: L.code })).pending, 'ikkinchi marta ism so‘ralmaydi');
}
console.log('\n' + (fail ? '❌' : '✅') + ' o‘tdi: ' + pass + ', yiqildi: ' + fail);
for (const b of bad) console.log('  ✗ ' + b);
// natija faylga ham — skript chiqishni yashirsa ham o'qiladi (test/.natija.txt, gitignore)
writeFileSync(
  new URL('./.natija.txt', import.meta.url),
  new Date().toISOString() +
    '\no‘tdi: ' +
    pass +
    ', yiqildi: ' +
    fail +
    '\n' +
    bad.map(b => '✗ ' + b).join('\n') +
    '\n',
);
process.exit(fail ? 1 : 0);
