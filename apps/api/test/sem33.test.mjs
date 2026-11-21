// DOYSE v33 — S2 seminar serveri: node test/sem33.test.mjs   (oldindan: sh test/reset.sh; wrangler dev --local --port 8787; .dev.vars: TG_API=http://127.0.0.1:9913)
// Tekshiriladi: konstruktor (shablonlar, aniq reja, JH Verdikt oxirida), «Mening rejalarim», arena bosqichlari (Y/J/T shakli),
// server boshqaradigan seminar (pult buyruqlari, telefon uzilgan — taymer o'zi ochadi va keyingi savolga o'tadi, hamma javob berdi — erta ochiladi),
// QR doska — faqat ko'rish kaliti (ses.push/ses.cmd yopiq, WebSocket 'v' roli, {t:'bd'}), «👀 Ustoz kuzatyapti», pult ma'lumoti,
// dars hisoboti (bot DM + endpoint), zaif mavzular xaritasi, maqtov/eslatma (bot DM, limit); ses.help — test/help33.test.mjs.
import http from 'node:http';
import fs from 'node:fs';
import { createHmac } from 'node:crypto';
const BASE = 'http://127.0.0.1:8787/api',
  WSB = 'ws://127.0.0.1:8787/api/ws';
const VARS = Object.fromEntries(
  fs
    .readFileSync(new URL('../.dev.vars', import.meta.url), 'utf8')
    .split('\n')
    .filter(l => /^\w+=/.test(l))
    .map(l => [l.split('=')[0], l.slice(l.indexOf('=') + 1).trim()]),
);
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 400) : ''));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
const until = async (f, ms = 15000, step = 400) => {
  const t0 = Date.now();
  let x;
  while (Date.now() - t0 < ms) {
    x = await f();
    if (x) return x;
    await sleep(step);
  }
  return null;
};

// soxta Telegram (TG_API) — bot xabarlari shu yerga keladi
const CALLS = [];
const srv = http.createServer((req, res) => {
  const b = [];
  req.on('data', c => b.push(c));
  req.on('end', () => {
    let p = {};
    try {
      p = JSON.parse(Buffer.concat(b).toString());
    } catch {}
    CALLS.push({ method: req.url.split('/').pop(), p });
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true, result: { message_id: CALLS.length } }));
  });
});
await new Promise(r => srv.listen(Number(new URL(VARS.TG_API || 'http://127.0.0.1:9913').port), '127.0.0.1', r));
const msgsTo = chat => CALLS.filter(c => c.method === 'sendMessage' && c.p.chat_id === chat).map(c => c.p.text);

const TOK = (await api({ a: 'login', pw: 'testparol1' })).tok,
  A = o => api({ tok: TOK, ...o });
await A({ a: 'dhn.setup' });
const hook = (upd, body) =>
  fetch(BASE + '/tg', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': VARS.TG_SECRET },
    body: JSON.stringify({ update_id: upd, ...body }),
  });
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
    createHmac('sha256', createHmac('sha256', 'WebAppData').update(VARS.BOT_TOKEN).digest()).update(dcs).digest('hex'),
  );
  return p.toString();
}
const dev = () =>
  Array.from({ length: 32 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 36)]).join('');
const sid = n => 'sidS33x' + n + 'yyyyyyyyyy';

try {
  // ---------- 0) yordamchi: o'qituvchi (bot) va DHN talabalari (Telegram) ----------
  const TG_T = 7700001,
    TG_S1 = 7700011 + Math.floor(Math.random() * 1e4) * 10,
    TG_S2 = TG_S1 + 1;
  let r = await A({ a: 'tg.code' });
  await hook(1, {
    message: {
      message_id: 1,
      from: { id: TG_T, is_bot: false, first_name: 'Ustoz' },
      chat: { id: TG_T, type: 'private' },
      date: 1,
      text: '/start t_' + r.code,
    },
  });
  const S1 = await api({
    a: 'tg.reg',
    init: initData({ id: TG_S1, first_name: 'A' }),
    gr: 'DHN',
    name: 'Semtest Alisher',
  });
  const S2 = await api({
    a: 'tg.reg',
    init: initData({ id: TG_S2, first_name: 'M' }),
    gr: 'DHN',
    name: 'Semtest Malika',
  });
  ok(S1.gr === 'DHN' && S2.gr === 'DHN', 'DHN talabalari (Telegram)', [S1.gr, S2.gr, S1.err]);

  // ---------- 1) konstruktor: shablonlar ----------
  r = await A({ a: 'ses.tpl', gr: '103', mid: 'm03' });
  ok(
    r.ok &&
      r.fan === 'jh' &&
      r.zLast === 1 &&
      r.tpl.map(t => t.id).join() === 'klassik,oyinli,tezkor,quizduel' &&
      r.tpl.every(t => t.min > 0 && (t.id === 'quizduel' || t.plan.at(-1).k === 'z')),
    'JH: 4 shablon (22.10: Quiz + Duel — Verdiktsiz), Verdikt oxirida, daqiqa',
    r.tpl,
  );
  ok(
    r.tpl.find(t => t.id === 'tezkor').min <= 22,
    'Tezkor ~20 daqiqa (23.10: vaqt ×1,5)',
    r.tpl.find(t => t.id === 'tezkor'),
  );
  ok(
    r.kinds.find(k => k.k === 'J').av >= 1 && r.kinds.find(k => k.k === 'a').av === 10,
    'JH: mavjud elementlar soni (av)',
    r.kinds,
  );
  r = await A({ a: 'ses.tpl', gr: 'DHN', ts: ['d01', 'd02', 'd03'] });
  ok(
    r.ok &&
      r.fan === 'dhn' &&
      r.zLast === 0 &&
      ['a', 'b', 'J', 'D', 'T', 'Y'].every(k => r.kinds.some(x => x.k === k)) &&
      !r.kinds.some(x => x.k === 'z'),
    'DHN: 6 tur, Verdikt yo‘q',
    r.kinds?.map(x => x.k),
  );
  ok(
    r.tpl.every(t => !t.plan.some(x => x.k === 'z')),
    'DHN shablonlarida yakuniy bosqich yo‘q',
    r.tpl,
  );

  // ---------- 2) «Mening rejalarim» ----------
  r = await A({
    a: 'ses.plan.save',
    name: '103 · Odatdagi seminar',
    fan: 'jh',
    plan: [
      { k: 'z', n: 1 },
      { k: 'a', n: 8 },
      { k: 'c', n: 4 },
      { k: 'D', n: 7 },
    ],
  });
  ok(
    r.ok && r.plan.plan.map(x => x.k).join('') === 'acDz' && r.plan.plan.find(x => x.k === 'D').n === 6,
    'saqlandi: Verdikt oxiriga, Duel 3 ga karrali',
    r,
  );
  const PID = r.plan?.id;
  r = await A({
    a: 'ses.plan.save',
    name: 'DHN atamalar',
    fan: 'dhn',
    plan: [
      { k: 'Y', n: 25 },
      { k: 'J', n: 2 },
      { k: 'D', n: 9 },
    ],
  });
  ok(r.ok, 'DHN reja saqlandi', r);
  r = await A({ a: 'ses.plans' });
  ok(r.ok && r.list.length === 2 && r.list.every(x => x.min > 0), 'ro‘yxat (2)', r);
  r = await A({ a: 'ses.plans', fan: 'dhn' });
  ok(r.list.length === 1 && r.list[0].fan === 'dhn', 'fan bo‘yicha filtr', r.list);
  r = await A({ a: 'ses.plan.del', id: PID });
  ok(r.ok, 'o‘chirildi');
  r = await A({ a: 'ses.plans' });
  ok(r.list.length === 1, 'endi 1 ta', r.list.length);

  // ---------- 3) JH aniq reja: tartib va soni, Verdikt doim oxirida ----------
  r = await A({
    a: 'ses.open',
    gr: '104',
    mid: 'm03',
    plan: [
      { k: 'J', n: 1 },
      { k: 'z', n: 1 },
      { k: 'a', n: 3 },
      { k: 'D', n: 3 },
      { k: 'c', n: 2 },
      { k: 'b', n: 2 },
    ],
  });
  ok(
    r.ok && JSON.stringify(r.plan) === JSON.stringify({ a: 'J', b: 'a', c: 'D', d: 'c', z: 'z' }),
    'JH reja: J,a,D,c + Verdikt oxirida (5-bosqich tashlandi)',
    r.plan,
  );
  ok(
    r.stages.a.length === 1 &&
      r.stages.b.length === 3 &&
      r.stages.c.length === 3 &&
      r.stages.d.length === 2 &&
      r.stages.z.length === 1 &&
      r.est > 0,
    'JH: har bosqich soni',
    r.stages,
  );
  const RJ = r.room;
  r = await A({ a: 'ses.plans' });
  ok(r.last?.jh?.plan?.length === 5, '«1 bosishda seminar»: oxirgi JH reja', r.last);
  r = await A({
    a: 'ses.plan',
    room: RJ,
    plan: [
      { k: 'z', n: 1 },
      { k: 'a', n: 2 },
      { k: 'T', n: 4 },
    ],
  }); // 13.10 (qaror 78): Verdikt majburiy emas — berilsa oxirida ok(r.ok && JSON.stringify(r.plan) === JSON.stringify({ a: 'a', b: 'T', z: 'z' }) && r.stages.b.length === 4, 'lobbida rejani almashtirish (konstruktor)', r.plan);
  {
    const seen = new Set();
    for (let i = 0; i < 40; i++) {
      r = await A({ a: 'ses.cmd', room: RJ, c: 'next' });
      if (!r.ok) break;
      seen.add(r.st.ph);
      if (r.st.ended) break;
    }
    ok(
      r.ok && r.st.ended === 1 && ['q', 'se'].every(p => seen.has(p)) && !seen.has('vote'),
      'JH pult: savollar → bosqich yakuni → yakun (13.10, qaror 79: «SOYA kim?» ovozi yo‘q)',
      [...seen],
    );
  }
  r = await A({ a: 'ses.open', gr: 'DHN', mid: 'dmx', ts: ['d01', 'd02'], plan: 'auto' });
  ok(
    r.ok && r.plan.a === 'a' && Object.keys(r.plan).length >= 3 && !Object.values(r.plan).includes('z'),
    'DHN «Avto»: Blits boshida + o‘yinlar',
    r.plan,
  );
  await A({ a: 'ses.end', room: r.room });

  // ---------- 4) DHN aniq reja: Y / J / T shakli ----------
  r = await A({
    a: 'ses.open',
    gr: 'DHN',
    mid: 'dmx',
    ts: ['d01', 'd02', 'd03'],
    plan: [
      { k: 'Y', n: 4 },
      { k: 'J', n: 1 },
      { k: 'T', n: 3 },
      { k: 'D', n: 3 },
      { k: 'b', n: 1 },
    ],
  });
  ok(
    r.ok && JSON.stringify(r.plan) === JSON.stringify({ a: 'Y', b: 'J', c: 'T', d: 'D', z: 'b' }),
    'DHN reja: 5 bosqich (yakuniysiz)',
    r.plan,
  );
  ok(
    r.stages.a.every(id => id.startsWith('dh_y.')) &&
      r.stages.b[0].startsWith('dh_j.') &&
      r.stages.c.every(id => id.startsWith('dh_t.')) &&
      r.stages.d.length === 3,
    'DHN elementlari: kartochkalardan',
    r.stages,
  );
  let R = r.room;
  r = await A({ a: 'ses.cmd', room: R, c: 'next' });
  ok(r.ok && r.st.ph === 'q' && r.st.idx === 0 && r.st.kind === 'Y' && r.st.drv === 1, 'pult: 1-bosqich (Y)', r);
  let s = await api({ a: 'st', room: R });
  ok(
    s.q &&
      s.q.g === 'Y' &&
      s.q.typ === 'mc' &&
      s.q.o.length === 4 &&
      s.q.c === undefined &&
      s.q.ttl &&
      s.kind === 'Y' &&
      s.drv === 1 &&
      s.snd === 1,
    'telefon: ☄️ ta’rif + 4 atama (javobsiz)',
    s.q,
  );
  const P = await A({ a: 'ses.pult', room: R });
  ok(P.ok && P.q && P.q.c >= 0 && P.q.c < 4 && P.q.iz, 'pult: to‘g‘ri javob faqat ustozda', P.q);
  for (let i = 0; i < 8; i++) r = await A({ a: 'ses.cmd', room: R, c: 'next' }); // ochish → keyingi … → bosqich yakuni
  ok(r.st.ph === 'se' && r.st.si === 0 && r.res && r.res.k === 'Y', 'Y bosqichi tugadi (natija serverda)', r);
  r = await A({ a: 'ses.cmd', room: R, c: 'next' });
  s = await api({ a: 'st', room: R });
  ok(
    r.st.si === 1 && s.q && s.q.g === 'J' && s.q.typ === 'pair' && s.q.l.length === 4 && s.q.o.length === 4,
    '🔗 juftlash: 4 atama ↔ 4 ta’rif',
    s.q,
  );
  await A({ a: 'ses.cmd', room: R, c: 'next' });
  await A({ a: 'ses.cmd', room: R, c: 'next' });
  r = await A({ a: 'ses.cmd', room: R, c: 'next' });
  s = await api({ a: 'st', room: R });
  ok(
    r.st.si === 2 &&
      s.q &&
      s.q.g === 'T' &&
      s.q.o.length >= 2 &&
      s.q.o.length <= 4 &&
      s.q.ttl === 'Qaysi mavzuga tegishli?',
    '🗂 tasnif: atama → mavzu savati',
    s.q,
  );
  r = await A({ a: 'ses.cmd', room: R, c: 'end' });
  ok(r.ok && r.end && r.st.ended === 1, 'pult: yakunlash', r);

  // ---------- 5) server boshqaradigan seminar: telefon uzilgan — taymer o'zi ochadi, keyingi savolga o'tadi ----------
  r = await A({
    a: 'ses.open',
    gr: 'DHN',
    mid: 'dmx',
    ts: ['d01', 'd02', 'd03'],
    plan: [
      { k: 'a', n: 4 },
      { k: 'Y', n: 4 },
    ],
  });
  R = r.room;
  ok(r.ok && r.plan.a === 'a' && r.plan.b === 'Y', 'DHN: Blits + Yomg‘ir', r.plan);
  r = await api({ a: 'join', room: R, sid: sid(1), stok: S1.stok, name: 'Semtest Alisher', team: 'DHN' });
  ok(r.ok, 'talaba 1 qo‘shildi', r);
  r = await api({ a: 'join', room: R, sid: sid(2), stok: S2.stok, name: 'Semtest Malika', team: 'DHN' });
  ok(r.ok, 'talaba 2 qo‘shildi', r);

  // QR doska: faqat ko'rish kaliti
  const DV = dev();
  r = await api({ a: 'dk.qr', dev: DV });
  ok(r.ok && /startapp=dk_[a-z0-9]{20}$/.test(r.q), 'dk.qr: QR matni (Telegram havolasi)', r);
  const QRQ = r.q;
  r = await A({ a: 'dk.pair', scan: 'nonsense dk_aaaaaaaaaaaaaaaaaaaa' });
  ok(r.err === 'code', 'noto‘g‘ri QR rad', r);
  r = await A({ a: 'dk.pair', scan: QRQ, name: '2-xona doskasi' });
  ok(r.ok && r.v === 1 && r.name === '2-xona doskasi', 'telefon QR ni skanerladi → doska (faqat ko‘rish)', r);
  r = await A({ a: 'dk.pair', scan: QRQ });
  ok(r.err === 'code', 'QR bir martalik', r);
  r = await api({ a: 'dk.poll', dev: DV });
  ok(r.ok && r.tok && r.v === 1, 'doska kalitni oldi', { ...r, tok: !!r.tok });
  const VK = r.tok,
    V = o => api({ tok: VK, ...o });
  r = await V({ a: 'dk.live' });
  ok(r.ok && r.cur === R && r.nm === '2-xona doskasi' && r.v === 1, 'doska: ustoz ochgan seminar o‘zi (cur)', r);
  for (const a of [
    'ses.push',
    'ses.cmd',
    'ses.end',
    'ses.data',
    'ses.plan',
    'ses.pult',
    'ses.watch',
    'ses.approve',
    'bank.all',
    'cfg',
    'dk.cmd',
  ]) {
    r = await V({ a, room: R, ph: 'q', si: 0, idx: 0, c: 'next' });
    ok(r.err === 'role', 'doska kaliti: yopiq — ' + a, r);
  }
  r = await A({ a: 'dk.list' });
  ok(
    r.list.some(x => x.nm === '2-xona doskasi' && x.v === 1),
    'doska eslab qolindi (ro‘yxatda)',
    r.list,
  );

  // doska WebSocket ('v'), talaba WebSocket (watch signali uchun)
  const bdMsgs = [],
    wsV = new WebSocket(WSB + '?role=t&room=' + R);
  let vAuth = null,
    vPush = null;
  await new Promise((res, rej) => {
    wsV.onopen = res;
    wsV.onerror = rej;
    setTimeout(rej, 5000);
  });
  wsV.onmessage = e => {
    let m;
    try {
      m = JSON.parse(e.data);
    } catch {
      return;
    }
    if (m.id === 1) vAuth = m.r;
    else if (m.id === 2) vPush = m.r;
    else bdMsgs.push(m);
  };
  wsV.send(JSON.stringify({ id: 1, a: 'auth', tok: VK }));
  const stuMsgs = [],
    wsS = new WebSocket(WSB + '?room=' + R + '&sid=' + sid(1));
  await new Promise((res, rej) => {
    wsS.onopen = res;
    wsS.onerror = rej;
    setTimeout(rej, 5000);
  });
  wsS.onmessage = e => {
    try {
      stuMsgs.push(JSON.parse(e.data));
    } catch {}
  };
  await until(() => vAuth, 3000, 100);
  ok(vAuth && vAuth.ok && vAuth.v === 1, 'doska WS: faqat ko‘rish roli', vAuth);
  ok(
    await until(() => bdMsgs.find(m => m.t === 'bd' && m.d.ok && m.d.ph === 'lobby'), 3000, 100),
    'doska WS: darhol holat (bd, lobbi)',
    bdMsgs.slice(-1),
  );
  wsV.send(JSON.stringify({ id: 2, a: 'ses.push', ph: 'q', si: 0, idx: 0 }));
  await until(() => vPush, 3000, 100);
  ok(vPush && vPush.err === 'role', 'doska WS orqali ham boshqara olmaydi', vPush);

  // pult: 1-savol, qisqa vaqt bilan (left) — so'ng telefon «uxlaydi» (hech qanday so'rov yo'q)
  r = await A({ a: 'ses.cmd', room: R, c: 'next', left: 1500 });
  ok(r.ok && r.st.ph === 'q' && r.st.idx === 0 && !r.st.reveal, 'pult: 1-savol (1,5 s)', r.st);
  const t0 = Date.now();
  const rev = await until(
    async () => {
      const x = await api({ a: 'st', room: R });
      return x.reveal && x.qi === 0 ? x : null;
    },
    12000,
    500,
  );
  ok(rev && rev.q && rev.q.c != null, 'telefonsiz: muddat tugadi → javob o‘zi ochildi (server)', {
    ms: Date.now() - t0,
    rev: rev && { qi: rev.qi, reveal: rev.reveal },
  });
  ok(
    await until(
      () =>
        bdMsgs.find(
          m => m.t === 'bd' && m.d.ph === 'q' && m.d.reveal && m.d.q?.c != null && Array.isArray(m.d.x?.race),
        ),
      4000,
      200,
    ),
    'doska: ochilgan javob + jamoalar poygasi',
    bdMsgs.slice(-1)[0]?.d?.x,
  );
  const nx = await until(
    async () => {
      const x = await api({ a: 'st', room: R });
      return x.qi === 1 && !x.reveal ? x : null;
    },
    12000,
    500,
  );
  ok(nx, 'telefonsiz: 6 s dan keyin keyingi savol (server)', nx && { qi: nx.qi });

  // hamma javob berdi → muddatdan oldin ochiladi (≥ 4 s)
  if (nx) {
    const q = nx.q;
    await sleep(300);
    await api({ a: 'ans', room: R, sid: sid(1), q: q.id, v: 0 });
    r = await A({ a: 'ses.pult', room: R });
    ok(
      r.ok &&
        r.cnt.act === 2 &&
        r.cnt.ans === 1 &&
        r.miss.length === 1 &&
        r.miss[0].n === 'Semtest Malika' &&
        r.miss[0].sids[0] === sid(2),
      'pult: javob bermaganlar ism-ism',
      r.cnt,
    );
    ok(r.bd === 1 && r.st.drv === 1 && r.st.at, 'pult: doska ulangan, holat kaliti', { bd: r.bd, at: r.st.at });
    ok(
      await until(() => bdMsgs.find(m => m.t === 'ba' && m.n === 1 && m.of === 2), 3000, 100),
      'doska: javob berganlar soni (ba) 1/2',
      bdMsgs.filter(m => m.t === 'ba'),
    );
    await api({ a: 'ans', room: R, sid: sid(2), q: q.id, v: 1 });
    const er = await until(
      async () => {
        const x = await api({ a: 'st', room: R });
        return x.qi === 1 && x.reveal ? x : null;
      },
      9000,
      300,
    );
    ok(er && nx.q.left - 0 > 9000, 'hamma javob berdi → javob muddatdan oldin ochildi', { er: !!er, left: nx.q.left });
  }
  // pauza / davom, stale himoya, +15 s, bayroqlar
  r = await A({ a: 'ses.cmd', room: R, c: 'pause' });
  ok(r.ok && r.st.pz === 1, 'pauza', r.st);
  await sleep(7000);
  r = await A({ a: 'ses.pult', room: R });
  ok(r.st.pz === 1 && r.st.idx === 1, 'pauzada keyingi savolga o‘tmaydi', r.st);
  r = await A({ a: 'ses.cmd', room: R, c: 'resume' });
  ok(r.ok && r.st.pz === 0, 'davom', r.st);
  r = await A({ a: 'ses.cmd', room: R, c: 'next', at: 'q:0:0:1' });
  ok(r.err === 'stale' && r.st, 'kechikkan bosish (at mos emas) — bajarilmaydi', r);
  r = await A({ a: 'ses.cmd', room: R, c: 'next', at: r.st.at });
  ok(r.ok && r.st.idx === 2 && !r.st.reveal, 'Keyingi ▶ (at mos)', r.st);
  const dl0 = r.st.dl;
  r = await A({ a: 'ses.cmd', room: R, c: 't15' });
  ok(r.st.dl - dl0 >= 14000, '+15 s', [dl0, r.st.dl]);
  r = await A({ a: 'ses.cmd', room: R, c: 'snd' });
  ok(r.st.snd === 0, 'effektlar o‘chdi', r.st);
  r = await A({ a: 'ses.cmd', room: R, c: 'mus', v: 0 });
  ok(r.st.mus === 0, 'musiqa o‘chdi', r.st);
  r = await A({ a: 'ses.cmd', room: R, c: 'rank' });
  ok(r.st.rk === 1, 'reyting doskada', r.st);
  s = await api({ a: 'st', room: R });
  ok(s.snd === 0 && s.mus === 0 && s.rk === 1, 'telefon/doska holatida bayroqlar', {
    snd: s.snd,
    mus: s.mus,
    rk: s.rk,
  });
  r = await V({ a: 'dk.view', room: R });
  ok(
    r.ok && r.x && r.x.snd === 0 && r.x.rk === 1 && Array.isArray(r.x.top) && r.x.act === 2 && !r.kk,
    'doska HTTP zaxira (dk.view)',
    r.x,
  );
  r = await A({ a: 'ses.cmd', room: R, c: 'rank' });
  r = await A({ a: 'ses.cmd', room: R, c: 'bogus' });
  ok(r.err === 'c', 'noma’lum buyruq rad', r);

  // «👀 Ustoz kuzatyapti» va ilovadan chiqqanlar
  r = await A({ a: 'ses.watch', room: R, sid: sid(1) });
  ok(r.ok && r.n === 1, 'watch signali yuborildi', r);
  ok(
    await until(() => stuMsgs.find(m => m.t === 'watch' && /Ustoz kuzatyapti/.test(m.m)), 3000, 100),
    'talaba ilovasi watch signalini oldi',
    stuMsgs.map(m => m.t),
  );
  r = await A({ a: 'ses.watch', room: R, sid: sid(1) });
  ok(r.ok && r.n === 0, 'watch: 15 s ichida takror yuborilmaydi', r);
  s = await api({ a: 'st', room: R });
  r = await api({ a: 'exit', room: R, sid: sid(2), q: s.open });
  ok(r.ok && r.n === 1, 'talaba 2 ilovadan chiqdi', r);
  r = await A({ a: 'ses.pult', room: R });
  ok(
    r.out.length === 1 && r.out[0].n === 'Semtest Malika' && r.out[0].ex === 1 && r.out[0].lt > 0,
    'pult: ilovadan chiqqanlar',
    r.out,
  );
  r = await api({ a: 'ses.help', room: R, sid: sid(1) });
  ok(r.err === 'kind', 'ses.help — tursiz rad (to‘liq sinov: test/help33.test.mjs)', r);

  // yakun → hisobot (bot DM ustozga va panel uchun)
  const c0 = CALLS.length;
  r = await A({ a: 'ses.cmd', room: R, c: 'end' });
  ok(r.ok && r.end, 'yakunlash', r);
  const rep = await until(
    () => msgsTo(TG_T).find(t => /Seminar hisoboti/.test(t) && /Davomat: <b>2 \/ 2<\/b>/.test(t)),
    8000,
    300,
  );
  ok(
    rep && /O‘rtacha natija/.test(rep) && /Eng qiyin savol/.test(rep),
    'bot: ustozga dars hisoboti (davomat, o‘rtacha, eng qiyin)',
    msgsTo(TG_T).slice(-1),
  );
  ok(
    CALLS.slice(c0).filter(c => c.method === 'sendMessage' && c.p.chat_id === TG_T && /Seminar hisoboti/.test(c.p.text))
      .length === 1,
    'hisobot bitta (eski tReport takrorlanmadi)',
    CALLS.slice(c0).map(c => c.p.chat_id),
  );
  r = await A({ a: 'ses.report', room: R });
  ok(
    r.ok &&
      r.att.x === 2 &&
      r.att.y >= 2 &&
      r.avg >= 0 &&
      r.fan === 'dhn' &&
      Array.isArray(r.behind) &&
      r.text.includes('Seminar hisoboti'),
    'ses.report (panel)',
    r,
  );
  wsV.close();
  wsS.close();

  // ---------- 6) zaif mavzular xaritasi ----------
  r = await A({ a: 'sem.weak', gr: 'DHN', fresh: 1 });
  ok(
    r.ok &&
      r.groups.join() === 'DHN' &&
      r.rooms >= 1 &&
      r.topics.length >= 1 &&
      r.topics.every(t => /^d\d\d$/.test(t.id) && t.n),
    'xarita: mavzu × guruh',
    r,
  );
  ok(
    Object.values(r.m || {}).some(row => row.DHN && row.DHN.n > 0 && row.DHN.pct >= 0),
    'xarita katakchalari (n, %)',
    r.m,
  );
  r = await A({ a: 'sem.weak', gr: 'DHN' });
  ok(r.cached === 1, 'xarita keshdan (1 soat)', r.cached);

  // ---------- 7) maqtov / eslatma ----------
  r = await A({
    a: 'stud.nudge',
    gr: 'DHN',
    name: 'Semtest Malika',
    k: 'r',
    pct: 31,
    topic: 'Davlat tushunchasi',
    dry: 1,
  });
  ok(r.ok && /^Malika, bugungi natija 31% bo‘ldi\. «Davlat tushunchasi»/.test(r.text), 'eslatma: tayyor matn', r);
  r = await A({ a: 'stud.nudge', gr: 'DHN', name: 'Semtest Alisher', k: 'p', text: 'Alisher, zo‘r ishladingiz! 👏' });
  ok(r.ok, 'maqtov yuborildi', r);
  ok(
    await until(() => msgsTo(TG_S1).find(t => /Ustozingizdan xabar/.test(t) && /zo‘r ishladingiz/.test(t)), 6000, 300),
    'talaba bot xabarini oldi',
    msgsTo(TG_S1),
  );
  r = await A({ a: 'stud.nudge', gr: 'DHN', name: 'Semtest Alisher', k: 'p' });
  ok(r.err === 'often', 'bitta talabaga 6 soatda 1 marta', r);
  r = await A({ a: 'stud.nudge', gr: 'DHN', name: 'Yoq Odam', k: 'p' });
  ok(r.err === 'nf', 'noma’lum talaba', r);
  r = await A({ a: 'stud.nudge.log', gr: 'DHN' });
  ok(r.ok && r.list.length === 1 && r.list[0].n === 'Semtest Alisher', 'jurnal', r);

  // ---------- 8) ustoz huquqlari ----------
  r = await A({ a: 'tch.set', name: 'Sem Ustoz', groups: ['103'], pw: 'semustoz77' });
  ok(r.ok, 'ustoz (103)', r);
  const TT = (await api({ a: 'login', pw: 'semustoz77' })).tok,
    T = o => api({ tok: TT, ...o });
  r = await T({ a: 'ses.pult', room: R });
  ok(r.err === 'role', 'ustoz boshqa guruh pultiga kira olmaydi', r);
  r = await T({ a: 'stud.nudge', gr: 'DHN', name: 'Semtest Malika', k: 'p', dry: 1 });
  ok(r.err === 'role', 'ustoz boshqa guruh talabasiga yozolmaydi', r);
  r = await T({ a: 'sem.weak' });
  ok(r.ok && r.groups.join() === '103', 'ustoz xaritasi — faqat o‘z guruhlari', r.groups);
  r = await T({ a: 'ses.plans' });
  ok(r.ok && r.list.length === 0, 'rejalar egasi bo‘yicha alohida', r.list);
} catch (e) {
  fails.push('xato: ' + (e?.stack || e));
}
srv.close();
console.log(`sem33: ${pass} o'tdi, ${fails.length} xato`);
fails.forEach(f => {
  console.log('  ✗ ' + f);
});
process.exit(fails.length ? 1 : 0);
