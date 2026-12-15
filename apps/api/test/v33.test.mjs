// v33 S1 (docs/API-v33-S1.md): unvon, tanga/do'kon, kunlik serial, Xato kitobi, Bugungi vazifa, juft seriya, simulyator, muzlatish.
// Oldindan: sh test/reset.sh; wrangler dev --local --test-scheduled --port 8787 (.dev.vars: TG_API=http://127.0.0.1:9911).
import http from 'node:http';
import { createHmac } from 'node:crypto';
import { execSync } from 'node:child_process';
import { SERIAL } from '../src/serial_data.mjs';
const BASE = 'http://127.0.0.1:8787/api',
  TOKEN = '123456:TEST-token-only-for-local',
  SECRET = 'local-test-secret';
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 400) : ''));
const rf = async (...a) => {
  for (let i = 0; ; i++) {
    try {
      return await fetch(...a);
    } catch (e) {
      if (i > 4) throw e;
      await new Promise(r => setTimeout(r, 800));
    }
  }
};
const api = async o =>
  (await rf(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
const sql = q =>
  execSync('npx wrangler d1 execute doyse --local --json --command ' + JSON.stringify(q), { stdio: 'pipe' }).toString();
const DAY = 864e5,
  dayTK = (t = Date.now()) => new Date(t + 5 * 3600e3).toISOString().slice(0, 10);
const CALLS = [];
const srv = http.createServer((req, res) => {
  const b = [];
  req.on('data', c => b.push(c));
  req.on('end', () => {
    const method = req.url.split('/').pop();
    let p = {};
    try {
      p = JSON.parse(Buffer.concat(b).toString());
    } catch {}
    CALLS.push({ method, p });
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true, result: { message_id: CALLS.length } }));
  });
});
await new Promise(r => srv.listen(9911, '127.0.0.1', r));
function initData(user) {
  const p = new URLSearchParams({
    auth_date: String(Math.floor(Date.now() / 1000)),
    query_id: 'AAA',
    user: JSON.stringify(user),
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
const base = 873300000 + Math.floor(Math.random() * 1e5),
  I = n => initData({ id: base + n, first_name: 'V' });
const TOK = (await api({ a: 'login', pw: 'testparol1' })).tok,
  A = o => api({ tok: TOK, ...o });

// 0) ma'lumotlar: serial (har fanda ≥ 14 qism, 3 savol, QOIDALAR.md uzunliklari)
for (const [fan, sr] of Object.entries(SERIAL)) {
  ok(sr.eps.length >= 14, fan + ': kamida 14 qism', sr.eps.length);
  sr.eps.forEach((e, i) => {
    ok(
      e.s.length >= 3 && e.s.length <= 6 && e.cliff && e.q.length === 3,
      `${fan} ${i + 1}: hikoya 3–6 gap, 3 savol, davomi`,
    );
    e.q.forEach((q, j) => {
      const L = `${fan} ${i + 1}.${j + 1}`;
      ok(
        q.q.length >= 15 &&
          q.q.length <= 250 &&
          q.o.length === 4 &&
          q.o.every(o => o && o.length <= 90) &&
          new Set(q.o).size === 4,
        L + ': savol/variantlar',
        q,
      );
      ok(
        q.e.length >= 10 && q.e.length <= 190 && q.s && /^(m(0[1-9]|1[0-5])|d(0[1-9]|1[0-5]))$/.test(q.t),
        L + ': izoh ≤ 190, manba, mavzu',
        [q.e.length, q.s, q.t],
      );
      if (fan === 'jh')
        ok(/^(\d{1,3}[⁰-⁹¹²³]*(:\d{1,2})?|D:[IVXL]+)$/.test(q.s), L + ': JK yoki darslik manba formati', q.s);
    });
  });
}

// 1) ro'yxat: A — 105-guruhda (seminar), B — guruhsiz
const ra = await api({ a: 'tg.reg', init: I(1), name: 'Vazifa Alisher' }),
  rb = await api({ a: 'tg.reg', init: I(2), name: 'Juft Botir' });
ok(ra.stok && rb.stok, 'ro‘yxat', [ra, rb]);
await A({ a: 'roster.addOne', gr: '105', name: 'Vazifa Alisher', team: 'BAYT' });
const L = await A({ a: 'grp.link', gr: '105' });
const j = await api({ a: 'tg.join', init: I(1), code: L.code });
const sa = (j.ok && j.stok) || (await api({ a: 'tg.auth', init: I(1) })).stok,
  sb = rb.stok;
ok((await api({ a: 'tg.auth', init: I(1) })).sgr === '105', 'A — 105-guruhda');

// 2) v33.home — boshlang'ich holat
let h = await api({ a: 'v33.home', stok: sa });
ok(
  h.ok && h.rank.k === 'bronza' && h.rank.next.k === 'kumush' && h.rank.up === null,
  'home: Bronza, keyingisi Kumush, tantana yo‘q',
  h.rank,
);
ok(
  h.prem === 0 &&
    h.pp.price === 19990 &&
    h.pp.full === 19990 &&
    h.pp.offerUntil === 0 &&
    h.pp.trialDays === 3 &&
    h.pp.until === 0,
  'home: Premium kartasi — oddiy narx, taymersiz, 3 kun sinov',
  h.pp,
); // 11.10: chegirma faqat haqiqiy taklifda
ok(
  h.coins === 50 &&
    h.inv.fz === 0 &&
    h.shop.length === 5 &&
    h.shop.map(x => x.id + ':' + x.p).join() === 'hn:200,h5:300,fz:400,fr_oltin:1500,th_tungi:2500' &&
    h.premAt === 0 &&
    !h.nb &&
    !h.cert,
  'home: 50 tanga (xush kelibsiz), Doyse Shop narxlari',
  [h.coins, h.inv],
);
ok(
  h.dt.n === 10 && h.dt.mix.s === 2 && h.dt.mix.x === 0 && h.dt.mix.n === 8,
  'home: vazifa aralashmasi (guruhda 2 seminarga)',
  h.dt,
);
ok(
  h.ser && h.ser.fan === 'jh' && h.ser.n === 'NurPay ishi' && h.ser.ep === 1 && h.ser.ready === 1 && h.ser.total >= 14,
  'home: serial 1-qism tayyor',
  h.ser,
);
ok(
  h.sud &&
    h.sud.open > h.t - 30 * 60e3 &&
    new Date(h.sud.open + 5 * 3600e3).getUTCDay() === 0 &&
    new Date(h.sud.open + 5 * 3600e3).getUTCHours() === 20,
  'home: Sud zali — yakshanba 20:00',
  h.sud,
);
ok(h.xk.total === 0 && h.pair === null && h.sim.left === 1, 'home: xato kitobi bo‘sh, juft yo‘q, simulyator 1', [
  h.xk,
  h.sim,
]);
const hb = await api({ a: 'v33.home', stok: sb });
ok(hb.ok && hb.dt.mix.s === 0 && hb.dt.mix.n === 10, 'guruhsiz: 10 yangi', hb.dt);

// 3) serial
const s1 = await api({ a: 'ser.get', stok: sa });
ok(
  s1.ok &&
    s1.ep === 1 &&
    s1.s.length >= 3 &&
    s1.qs.length === 3 &&
    s1.qs.every(q => Number.isInteger(q.c) && q.e && q.s.startsWith('📚')) &&
    !s1.cliff,
  'ser.get 1-qism',
  s1,
);
const d1 = await api({ a: 'ser.done', stok: sa, ep: 1, ans: s1.qs.map(q => q.c) });
ok(
  d1.ok && d1.right === 3 && d1.coins === 5 && d1.cliff && d1.info.ep === 2 && d1.info.ready === 0,
  '1-qism: 3/3, +5 tanga, davomi ertaga',
  d1,
);
ok((await api({ a: 'ser.done', stok: sa, ep: 1, ans: [0, 0, 0] })).dup === 1, 'qayta yuborish — hisoblanmaydi');
ok((await api({ a: 'ser.get', stok: sa, ep: 2 })).err === 'locked', '2-qism hali yopiq');
const T1 = Date.now() + DAY + 60e3;
const s2 = await api({ a: 'ser.get', stok: sa, tt: T1 });
ok(s2.ok && s2.ep === 2, 'ertasi kuni 2-qism ochildi', s2.info || s2);
const d2 = await api({ a: 'ser.done', stok: sa, tt: T1, ep: 2, ans: s2.qs.map(q => (q.c + 1) % 4) });
ok(d2.right === 0 && d2.coins === 5, '2-qism: hammasi xato', d2);
const T3 = Date.now() + 3 * DAY + 60e3,
  s3i = await api({ a: 'ser.get', stok: sa, tt: T3 });
ok(
  s3i.info.avail === 4 && s3i.ep === 3 && s3i.info.miss === 1,
  'o‘tkazib yuborilgan qismlarni yetkazib olish mumkin',
  s3i.info,
);

// 4) Xato kitobi (1-3-7-14)
let x = await api({ a: 'xk.due', stok: sa });
ok(x.ok && x.total === 3 && x.due === 0, 'xato kitobi: 3 ta, hali muddati kelmagan', x);
x = await api({ a: 'xk.due', stok: sa, tt: T1 + DAY });
ok(x.qs.length === 3 && x.by[0].n === 3 && x.qs.every(q => Number.isInteger(q.c)), '+1 kun: 3 ta takrorga', x);
let xa = await api({
  a: 'xk.ans',
  stok: sa,
  tt: T1 + DAY,
  res: [
    { id: x.qs[0].id, ok: 1 },
    { id: x.qs[1].id, ok: 0 },
    { id: 'yoq_id', ok: 0 },
  ],
});
ok(
  xa.ok && xa.n === 2 && xa.total === 3 && xa.due === 1,
  'to‘g‘ri → 3 kunga, xato → yana 1 kun, begona id e’tiborsiz',
  xa,
);
x = await api({ a: 'xk.due', stok: sa, tt: T1 + 4 * DAY + 60e3 });
ok(x.by[1].n === 1, '3 kundan keyin 2-bosqich', x.by);
await api({ a: 'xk.ans', stok: sa, tt: T1 + 4 * DAY + 60e3, res: [{ id: x.qs.find(q => q.step === 1).id, ok: 1 }] });
x = await api({ a: 'xk.due', stok: sa, tt: T1 + 12 * DAY });
const st2 = x.qs.find(q => q.step === 2);
ok(
  st2,
  '7 kunlik bosqich',
  x.qs.map(q => q.step),
);
xa = await api({ a: 'xk.ans', stok: sa, tt: T1 + 12 * DAY, res: [{ id: st2.id, ok: 1 }] });
ok(xa.total === 3, '7 kunlikdan keyin yana 14 kun kutadi', xa);
xa = await api({ a: 'xk.ans', stok: sa, tt: T1 + 26 * DAY, res: [{ id: st2.id, ok: 1 }] });
ok(xa.total === 2, '4 bosqichdan o‘tgan savol kitobdan chiqdi', xa);

// 5) Bugungi vazifa (+1 kun: 3 ta xato takrori kiradi)
let dt = await api({ a: 'dt.get', stok: sa, tt: T1 + DAY });
const why = dt.qs?.reduce((m, q) => ((m[q.why] = (m[q.why] || 0) + 1), m), {});
ok(
  dt.ok && dt.qs.length === 10 && why.x === 1 && why.s === 2 && why.n === 7,
  'dt: 1 takror (faqat 1 tasining muddati kelgan) + 2 seminar + 7 yangi',
  why,
);
ok(
  dt.qs.every(q => q.q && q.o.length >= 2 && Number.isInteger(q.c)),
  'dt savollari to‘liq',
);
const dtAgain = await api({ a: 'dt.get', stok: sa, tt: T1 + DAY });
ok(dtAgain.qs.map(q => q.id).join() === dt.qs.map(q => q.id).join(), 'kun ichida o‘sha savollar');
// bugungi (haqiqiy) kun vazifasi — streak va tanga uchun
dt = await api({ a: 'dt.get', stok: sa });
let r1 = await api({ a: 'dt.ans', stok: sa, i: 0, j: dt.qs[0].c });
ok(r1.ok && r1.right === 1 && !r1.done, 'dt.ans bitta javob', r1);
r1 = await api({ a: 'dt.ans', stok: sa, i: 0, j: (dt.qs[0].c + 1) % 4 });
ok(r1.right === 1, 'birinchi javob o‘zgarmaydi', r1);
r1 = await api({ a: 'dt.ans', stok: sa, ans: dt.qs.map(q => q.c) });
ok(
  r1.done === 1 && r1.res.right === 10 && r1.res.coins === 10 && r1.res.streak >= 1,
  'vazifa yakunlandi: 10/10, +10 tanga, seriya',
  r1,
);
h = await api({ a: 'v33.home', stok: sa });
ok(
  h.dt.done === 1 && h.streak.alive === true && h.coins === 50 + 5 + 5 + 10 + 13,
  'home: vazifa bajarildi, tanga 83 (50 + 2×5 + 10 + 13 to‘g‘ri)',
  [h.dt, h.coins],
);
ok((await api({ a: 'me.stats', stok: sa })).kd === 1, 'me.stats: kunlik ish belgisi');

// 6) Doyse Shop (11.10, 8-poll: narxlar mehnat bilan yetiladigan; Premium 7 kun — tangaga, 30 kunda 1 marta)
let bb = await api({ a: 'shop.buy', stok: sa, id: 'fz' });
ok(bb.err === 'coins' && bb.need === 400 && bb.have === 83, 'tanga yetmaydi (muzlatish 400)', bb);
const pkA = JSON.parse(sql(`SELECT pk FROM mem WHERE tg = ${base + 1}`))[0].results[0].pk;
const bonus = n =>
  sql(`UPDATE kv SET v = json_set(v, '$.b', json_extract(v, '$.b') + ${n}) WHERE k = 'w3t_${base + 1}'`); // sinov uchun bonus
await api({ a: 'act.add', stok: sa, n: 50, ok: 50 }); // +50 tanga (har to'g'ri javob)
bonus(3500);
bb = await api({ a: 'shop.buy', stok: sa, id: 'fz' });
ok(bb.ok && bb.inv.fz === 1 && bb.coins === 83 + 50 + 3500 - 400, 'muzlatish sotib olindi (400)', bb);
bb = await api({ a: 'shop.buy', stok: sa, id: 'fr_oltin' });
ok(bb.ok && bb.own.includes('fr_oltin') && bb.coins === 1733, 'oltin ramka (1500)', bb);
ok((await api({ a: 'shop.buy', stok: sa, id: 'fr_oltin' })).err === 'owned', 'ikkinchi marta — yo‘q');
ok((await api({ a: 'shop.equip', stok: sa, fr: 'fr_oltin' })).fr === 'fr_oltin', 'ramka taqildi');
ok((await api({ a: 'shop.equip', stok: sa, th: 'th_tungi' })).err === 'item', 'sotib olinmagan mavzu taqilmaydi');
ok((await api({ a: 'shop.buy', stok: sa, id: 'yoq' })).err === 'item', 'noma’lum mahsulot');
ok((await api({ a: 'shop.buy', stok: sa, id: 'prem3' })).err === 'item', 'eski «Premium 3 kun» (XP) olib tashlangan');
h = await api({ a: 'v33.home', stok: sa });
ok(h.coins === 1733 && h.fr === 'fr_oltin', 'balans: 1733, ramka taqilgan', [h.coins, h.fr]);
ok(
  (await api({ a: 'shop.buy', stok: sa, id: 'prem7' })).err === 'item',
  '11.11: «Premium 7 kun» tanga evaziga sotilmaydi (soxta ball → Premium yopildi)',
);
await api({ a: 'prog.save', stok: sa, blob: { xp: 4000, ts: Date.now(), prog6: {}, mist6: {} } });
h = await api({ a: 'v33.home', stok: sa });
ok(h.rank.k === 'kumush' && h.rank.up?.to === 'kumush', 'unvon ko‘tarildi: Kumush (tantana bir marta)', h.rank);
ok((await api({ a: 'v33.home', stok: sa })).rank.up === null, 'tantana qayta chiqmaydi');
sql(
  `INSERT OR REPLACE INTO sub (pk, until, trial, src, ts) VALUES ('${pkA}', ${Date.now() + 7 * DAY}, 0, 'admin', ${Date.now()})`,
); // keyingi qadamlar (sim: cheksiz) uchun A — Premium; ilgari tanga evaziga olinardi
// 🏅 nishon va 📜 sertifikat (site/diploma.html, kind: cert)
ok((await api({ a: 'shop.buy', stok: sa, id: 'nb_bilim' })).err === 'item', '13.10: nishon sotuvda yo‘q');
ok((await api({ a: 'shop.cert', stok: sa })).err === 'item', 'sertifikat sotib olinmagan — ochilmaydi');
// 12.11 (qaror 26): sertifikat do'konda yo'q — Akademiya kursi yakunida beriladi (akprog.mjs)
ok((await api({ a: 'shop.buy', stok: sa, id: 'cert' })).err === 'item', '12.11: sertifikat sotuvda yo‘q');

// 7) juft seriya
const inv = await api({ a: 'pair.invite', stok: sb });
ok(inv.ok && inv.url.includes('startapp=pair_' + inv.code), 'taklif havolasi', inv);
ok((await api({ a: 'pair.join', stok: sb, code: inv.code })).err === 'self', 'o‘zi bilan — yo‘q');
ok((await api({ a: 'pair.join', stok: sa, code: 'yoqkod' })).err === 'code', 'noto‘g‘ri kod');
const pj = await api({ a: 'pair.join', stok: sa, code: 'pair_' + inv.code });
ok(pj.ok && pj.with === 'Juft Botir', 'juftlik tuzildi', pj);
ok((await api({ a: 'pair.invite', stok: sa })).err === 'paired', 'juftlikda — yangi taklif yo‘q');
h = await api({ a: 'v33.home', stok: sa });
ok(h.pair && h.pair.name === 'Juft Botir' && h.pair.me === 0, 'home: juft', h.pair); // A vazifasini juftlikdan oldin bajargan
const c0 = CALLS.length,
  dtb = await api({ a: 'dt.get', stok: sb });
const rb2 = await api({ a: 'dt.ans', stok: sb, ans: dtb.qs.map(q => q.c) });
ok(rb2.res?.notified === 1, 'B bajardi → A ga bot xabari', rb2.res);
await new Promise(r => setTimeout(r, 1500));
const msg = CALLS.slice(c0).find(
  c => c.method === 'sendMessage' && c.p.chat_id === base + 1 && /vazifa/.test(c.p.text),
);
ok(
  msg && /bugungi vazifani bajardi/.test(msg.p.text) && msg.p.reply_markup?.inline_keyboard?.[0]?.[0]?.web_app,
  'xabar matni va Mini App tugmasi',
  msg?.p,
);
h = await api({ a: 'v33.home', stok: sb });
ok(h.pair.me === 1 && h.pair.them === 0 && h.pair.n === 0, 'B: bugun men ✓, sherik ⏳', h.pair);

// 8) imtihon simulyatori: bepul — haftasiga 1 marta (B), Premium — cheksiz (A)
const sm = await api({ a: 'sim.start', stok: sb });
ok(
  sm.ok && sm.n === 50 && sm.min === 60 && sm.qs.every(q => q.c === undefined && q.e === undefined),
  'simulyator: 50 savol, 60 daqiqa, javobsiz',
  { n: sm.n, q0: sm.qs?.[0] },
);
ok((await api({ a: 'sim.start', stok: sb })).err === 'limit', 'bepul: haftasiga 1 marta');
const sf = await api({ a: 'sim.finish', stok: sb, ans: sm.qs.map(() => 0) });
ok(
  sf.ok && sf.n === 50 && [2, 3, 4, 5].includes(sf.grade) && sf.rev.length === 50 && Number.isInteger(sf.rev[0].c),
  'natija va baho prognozi',
  { pct: sf.pct, grade: sf.grade },
);
ok((await api({ a: 'sim.finish', stok: sb, ans: [] })).err === 'nosess', 'qayta yakunlash — yo‘q');
ok((await api({ a: 'v33.home', stok: sb })).sim.last?.grade === sf.grade, 'home: oxirgi prognoz');
ok((await api({ a: 'sim.start', stok: sa })).ok && (await api({ a: 'sim.start', stok: sa })).ok, 'Premium: cheksiz');

// 9) bot quizidagi xato → Xato kitobi (engage.onPollAnswer)
const QZ = (await import('../src/quiz_data.mjs')).QZ,
  qid = QZ[5].id,
  xk0 = (await api({ a: 'xk.due', stok: sb })).total;
sql(
  `INSERT INTO qpoll (id, chat, tg, qid, c, grp, ts) VALUES ('V33P1', ${base + 2}, ${base + 2}, '${qid}', 1, 0, ${Date.now()})`,
);
await rf(BASE + '/tg', {
  method: 'POST',
  headers: { 'content-type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': SECRET },
  body: JSON.stringify({
    update_id: 9,
    poll_answer: { poll_id: 'V33P1', user: { id: base + 2, is_bot: false, first_name: 'J' }, option_ids: [0] },
  }),
});
x = await api({ a: 'xk.due', stok: sb });
ok(x.total === xk0 + 1, 'bot quizidagi xato kitobga tushdi', [xk0, x.total]);

// 10) muzlatish (soatlik cron): kecha bajarilmagan, oldingi kun bajarilgan → muzlatish sarflanadi, seriya uzilmaydi
const y2 = dayTK(Date.now() - 2 * DAY);
sql(`INSERT INTO act (pk, day, n, ok) VALUES ('${pkA}', '${y2}', 12, 10)`);
sql(`DELETE FROM kv WHERE k LIKE 'v33fz_%'`);
await rf('http://127.0.0.1:8787/__scheduled?cron=' + encodeURIComponent('0 * * * *'));
await new Promise(r => setTimeout(r, 4000));
h = await api({ a: 'v33.home', stok: sa });
ok(
  h.inv.fz === 0 && h.streak.frozen.includes(dayTK(Date.now() - DAY)) && h.streak.streak >= 3,
  'muzlatish sarflandi: kecha saqlandi, seriya ≥ 3',
  h.streak,
);
ok((await api({ a: 'me.stats', stok: sa })).streak === h.streak.streak, 'me.stats ham muzlatishni hisobga oladi');

// 11) Talaba ko'zi / auth
ok((await api({ a: 'v33.home' })).err === 'auth', 'auth kerak');
ok(
  (await api({ a: 'pair.leave', stok: sa })).ok && (await api({ a: 'v33.home', stok: sb })).pair === null,
  'juftlikdan chiqish — ikkalasida ham',
);

// 12) Haftalik musobaqa sovrini (11.10, 8-poll): 18.10 dan Premium yo'q — har fan reytingida TOP-10 ga 100…10 tanga, kamida 10/20 ball; 11.10 qayta ishlanmaydi
const jv = s => JSON.parse(s)[0].results,
  wb = pk => {
    const r = jv(sql(`SELECT v FROM kv WHERE k = 'w3_${pk}'`))[0];
    return r ? JSON.parse(r.v) : null;
  };
const subOf = pk => Number(jv(sql(`SELECT COALESCE(MAX(until), 0) u FROM sub WHERE pk = '${pk}'`))[0].u);
const CJ = 'c2026-10-18',
  CD = CJ + '_dhn',
  CO = 'c2026-10-11',
  JP = Array.from({ length: 11 }, (_, i) => 'ctj' + String(i + 2).padStart(2, '0'));
const row = (cid, pk, sc, ms) => `('${cid}', '${pk}', 'T ${pk}', '105', ${sc}, ${ms}, '[]', ${Date.now()}, 1)`;
sql(
  `INSERT OR REPLACE INTO cres (cid, pk, name, gr, score, ms, ans, ts, done) VALUES ${[
    row(CJ, pkA, 20, 100),
    ...JP.map((pk, i) => row(CJ, pk, Math.max(10, 19 - i), 200 + i)),
    row(CD, 'ctd01', 12, 100),
    row(CD, 'ctd02', 10, 100),
    row(CD, 'ctd03', 9, 100),
    row(CO, 'cto01', 15, 100),
  ].join(', ')}`,
);
sql(
  `INSERT OR REPLACE INTO kv (k, v) VALUES ('ct_pz_${CO}_cto01', '1'), ('w3_cto01', '{"o0":0,"b":550,"s":0,"ct_c20261011":1}')`,
); // 11.10 — allaqachon o'tkazilgan
const sA0 = subOf(pkA),
  cA0 = (await api({ a: 'v33.home', stok: sa })).coins,
  c1 = CALLS.length;
let cf = await A({ a: 'engage.run', part: 'finish', cid: CJ });
ok(
  cf.ok &&
    cf.n === 12 &&
    cf.won.map(x => x.i + ':' + x.coins).join() === '1:100,2:90,3:80,4:70,5:60,6:50,7:40,8:30,9:20,10:10',
  'JH: TOP-10 ga 100…10 tanga, 11-o‘rin (10 ball) — yo‘q',
  cf,
);
ok(
  JP.slice(0, 9).every((pk, i) => wb(pk)?.b === 50 + 90 - i * 10 && wb(pk)?.ct_c20261018 === 1) &&
    !wb(JP[9]) &&
    !wb(JP[10]),
  'JH: hamyonlarga yozildi (bir martalik belgi)',
  JP.map(wb),
);
ok(subOf(pkA) === sA0 && JP.every(pk => !subOf(pk)), 'JH: Premium kunlari berilmadi', [sA0, subOf(pkA)]);
ok((await api({ a: 'v33.home', stok: sa })).coins === cA0 + 100, '1-o‘rin: +100 tanga balansda');
ok(
  jv(sql(`SELECT COUNT(*) n FROM badge WHERE b = 'top3' AND pk IN ('${pkA}', 'ctj02', 'ctj03', 'ctj04')`))[0].n === 3,
  'TOP-3 nishoni saqlandi (faqat 3 ta)',
);
await new Promise(r => setTimeout(r, 2500));
const rm = CALLS.slice(c1).find(
  c => c.method === 'sendMessage' && c.p.chat_id === base + 1 && /Musobaqa yakunlandi/.test(c.p.text),
);
ok(
  rm &&
    /1-o‘rin: 20\/20/.test(rm.p.text) &&
    rm.p.text.includes('🪙 +100 coin — Doyse Shop’da sarflang!') &&
    !/Premium/.test(rm.p.text),
  'bot xabari: o‘rin, ball, tanga',
  rm?.p?.text,
);
cf = await A({ a: 'engage.run', part: 'finish', cid: CJ });
ok(cf.ok && cf.won.length === 0 && wb(JP[0]).b === 140, 'JH: qayta ishga tushirilsa — qayta berilmaydi', cf);
cf = await A({ a: 'engage.run', part: 'finish', cid: CD });
ok(
  cf.ok &&
    cf.won.map(x => x.pk + ':' + x.coins).join() === 'ctd01:100,ctd02:90' &&
    !wb('ctd03') &&
    wb('ctd02').ct_c20261018dhn === 1,
  'DHN: o‘z reytingi, 10 ball — bor, 9 ball — yo‘q',
  cf,
);
ok(!subOf('ctd01'), 'DHN: Premium yo‘q');
cf = await A({ a: 'engage.run', part: 'finish', cid: CO });
ok(
  cf.ok && cf.n === 1 && cf.won.length === 0 && wb('cto01').b === 550 && !subOf('cto01'),
  '11.10: qayta ishlanmadi (tanga ham, Premium ham yo‘q)',
  [cf, wb('cto01'), subOf('cto01')],
);
sql(`DELETE FROM cres WHERE cid IN ('${CJ}', '${CD}', '${CO}')`);

console.log(`v33: ${pass} o'tdi, ${fails.length} xato`);
fails.forEach(f => {
  console.log('  ✗ ' + f);
});
srv.close();
process.exit(fails.length ? 1 : 0);
