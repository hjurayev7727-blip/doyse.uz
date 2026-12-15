// P5 (16.12): takrorlash navbati (1-3-7-14 kun, Toshkent kuni) va haftalik guruh ligasi (a'zolik, XP, do'stlar).
// node --import ./test/_cfstub.mjs test/takror.unit.mjs
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { Store } from '../src/store.mjs';
import { XK_DAYS, XK_MAX, XKS, javobYoz, qisqart, sertYoz, xkDueIds, xkStat } from '../src/takror.mjs';
import { streakOf, weekStart } from '../src/engage.mjs';
import { dayTK } from '../src/util.mjs';

let n = 0;
const ok = (c, m) => (assert.ok(c, m), n++);
const teng = (a, b, m) => (assert.deepEqual(a, b, m), n++);
const DAY = 864e5,
  tk = s => Date.parse(s + '+05:00');

// ---------- oraliqlar va kun chegarasi ----------
teng(XK_DAYS, [1, 3, 7, 14], 'oraliqlar');
{
  const b = {},
    kech = tk('2026-12-16T23:59:30');
  ok(javobYoz(b, 'q', 0, kech), 'xato yozildi');
  teng(b.q, [0, tk('2026-12-17T00:00:00'), 1], 'muddat — ertangi kun 00:00 (Toshkent)');
  ok(xkStat(b, kech + 29e3).due === 0, '23:59:59 — hali yo‘q');
  ok(xkStat(b, kech + 30e3).due === 1, '00:00:00 — navbatda');
  ok(
    xkStat(b, Date.parse('2026-12-16T19:00:00Z')).due === 1 && xkStat(b, Date.parse('2026-12-16T18:59:59Z')).due === 0,
    'chegara UTC 19:00, UTC yarim tuni emas',
  );
  ok(!javobYoz(b, 'q', 1, kech + 10e3) && b.q[0] === 0, 'muddati kelmagan savolga to‘g‘ri — bosqich sakramaydi');
}
{
  // 1 → 3 → 7 → 14 → chiqadi; kunning istalgan soatida
  const b = {};
  let t = tk('2026-12-01T22:00:00');
  javobYoz(b, 'q', 0, t);
  const kunlar = [];
  for (let i = 0; i < 4; i++) {
    const oldin = t;
    t = b.q[1] + (i % 2 ? 0 : 20 * 3600e3);
    kunlar.push(Math.round((Date.parse(dayTK(t)) - Date.parse(dayTK(oldin))) / DAY));
    ok(!javobYoz({ ...b }, 'q', 1, b.q[1] - 1), 'bir ms oldin — erta');
    ok(javobYoz(b, 'q', 1, t), 'to‘g‘ri javob ' + i);
    if (i < 3) ok(b.q[0] === i + 1, 'bosqich ' + (i + 1));
  }
  teng(kunlar, [1, 3, 7, 14], 'haqiqiy oraliqlar');
  ok(!('q' in b), '14 kunlikdan keyin navbatdan chiqdi');
}
{
  // xato — istalgan bosqichdan 1 kunga qaytaradi; qiyin savol oldinda
  const t = tk('2026-12-16T10:00:00'),
    b = { a: [3, t - 5 * DAY], oson: [0, t - 9 * DAY, 1], kel: [0, t + DAY, 5] };
  javobYoz(b, 'a', 0, t);
  teng(b.a, [0, tk('2026-12-17T00:00:00'), 2], '14 kunlikdan 1 kunga; eski yozuv (sonsiz) — bitta xato deb olinadi');
  teng(xkDueIds(b, t + DAY), ['kel', 'a', 'oson'], 'ko‘p xato qilingani oldinda');
  teng(xkDueIds(b, t), ['oson'], 'muddati kelmagani chiqmaydi');
  ok(xkStat({ e: [2, t + 3600e3] }, t).due === 1, 'eski aniq soatli muddat — o‘sha kuni boshidan');
  teng(
    xkStat(b, t + DAY).by.map(x => x.d),
    [1, 3, 7, 14],
    'bosqichlar bo‘yicha hisob',
  );
  const kop = Object.fromEntries(Array.from({ length: XK_MAX + 5 }, (_, i) => ['k' + i, [0, t + i]]));
  const q = qisqart(kop);
  ok(Object.keys(q).length === XK_MAX && q.k0 && !q['k' + (XK_MAX + 4)], 'kitob chegarasi');
}

// ---------- baza ----------
const D = new DatabaseSync(':memory:');
for (const f of ['schema.sql', 'migrate_sert.sql']) D.exec(readFileSync(new URL('../' + f, import.meta.url), 'utf8'));
let sorov = 0,
  yozuv = 0;
const stmt = q => {
  const st = D.prepare(q);
  let a = [];
  const sana = () => (sorov++, /^\s*(INSERT|UPDATE|DELETE)/.test(q) && yozuv++);
  const o = {
    bind: (...x) => ((a = x.map(v => (v === undefined ? null : v))), o),
    run: async () => (sana(), { meta: { changes: Number(st.run(...a).changes) } }),
    first: async () => (sana(), st.get(...a) ?? null),
    all: async () => (sana(), { results: st.all(...a), meta: {} }),
  };
  return o;
};
const db = { prepare: stmt, batch: async L => Promise.all(L.map(s => s.all())) };
const env = { AI_ON: '0', TG_API: 'http://127.0.0.1:1' };
const S = () => new Store(db, env);
const kv = async k => S().get(k);
const { session } = await import('../src/sayt.mjs');
const { stokIssue } = await import('../src/stok.mjs');
const { PUBLIC_SERT } = await import('../src/sert.mjs');
const { PUBLIC_V33 } = await import('../src/v33.mjs');
const { PUBLIC_MODES } = await import('../src/modes.mjs');
const { PUBLIC_GLIGA } = await import('../src/guruhliga.mjs');

async function odam(tg, name, { gr = null, fan = 'jh' } = {}) {
  const pk = `u:${tg}:${fan}`;
  D.prepare("INSERT OR REPLACE INTO tg_user (tg, r, st, name, pk, ts) VALUES (?, 's', 'ok', ?, ?, 1)").run(
    tg,
    name,
    pk,
  );
  D.prepare('INSERT INTO mem (pk, tg, fan, gr, name, ts) VALUES (?, ?, ?, ?, ?, 1)').run(pk, tg, fan, gr, name);
  return {
    tg,
    pk,
    stok: await stokIssue(S(), { pk, gr: gr || 'MEHMON', name, tg }),
    token: (await session(S(), tg, name)).token,
  };
}
const faol = (pk, day, m, o) =>
  D.prepare('INSERT OR REPLACE INTO act (pk, day, n, ok) VALUES (?, ?, ?, ?)').run(pk, day, m, o);

// ---------- seriya Toshkent kuni bo'yicha ----------
const A = await odam(1, 'Aliyev Anvar');
{
  faol(A.pk, dayTK(Date.now()), 10, 5);
  faol(A.pk, dayTK(Date.now() - DAY), 12, 5);
  const st = await streakOf(S(), A.pk);
  ok(st.streak === 2, 'seriya: bugun + kecha (Toshkent kuni)');
  ok(
    dayTK(Date.parse('2026-12-16T18:59:59Z')) === '2026-12-16' &&
      dayTK(Date.parse('2026-12-16T19:00:00Z')) === '2026-12-17',
    'kun almashishi — 00:00 Toshkent',
  );
}

// ---------- fan navbati: xk.ans → smart.start ----------
{
  const bz = await PUBLIC_V33['xk.due'](S(), { stok: A.stok });
  ok(bz.ok && bz.total === 0, 'kitob bo‘sh');
  const sm = await PUBLIC_MODES['smart.start'](S(), { stok: A.stok });
  ok(sm.ok && sm.qs.length && !sm.navbat, 'navbat bo‘sh — avvalgi «Aqlli mashq»');
  const ids = sm.qs.slice(0, 3).map(q => q.id);
  yozuv = 0;
  const x = await PUBLIC_V33['xk.ans'](S(), { stok: A.stok, res: ids.map(id => ({ id, ok: 0 })) });
  ok(x.total === 3 && x.due === 0, '3 ta xato, bugun muddati yo‘q');
  ok(yozuv === 1, 'uchta javob — bitta yozuv: ' + yozuv);
  const B = await kv('xk_' + A.pk);
  for (const id of ids) B[id][1] -= DAY;
  await S().set('xk_' + A.pk, B);
  const s2 = await PUBLIC_MODES['smart.start'](S(), { stok: A.stok });
  ok(
    s2.ok &&
      s2.navbat === 3 &&
      s2.qs.length === 3 &&
      s2.qs.every(q => ids.includes(q.id) && q.why === 'x' && Number.isInteger(q.c)),
    '«Xatolar ustida ishlash» navbatdan',
  );
  const uy = await PUBLIC_V33['v33.home'](S(), { stok: A.stok });
  ok(uy.xk.due === 3 && uy.xk.sert === 0, 'v33.home: N = 3');
  const x2 = await PUBLIC_V33['xk.ans'](S(), {
    stok: A.stok,
    res: [
      { id: ids[0], ok: 1 },
      { id: ids[1], ok: 1 },
      { id: ids[2], ok: 0 },
    ],
  });
  ok(x2.due === 0 && x2.total === 3, 'javobdan keyin N = 0');
}

// ---------- sertifikat navbati: sert.finish → sert.xk ----------
{
  const L = [];
  for (let i = 0; i < 6; i++)
    L.push(
      Number(
        D.prepare(
          "INSERT INTO sert_savol (qonun, mavzu, tur, q, o, c, holat, ts) VALUES ('konst', '2.1', 'y1', ?, ?, 0, 'ok', 1)",
        ).run('Savol ' + i, JSON.stringify(['togri', 'xato', 'boshqa', 'yana'])).lastInsertRowid,
      ),
    );
  const t = await PUBLIC_SERT['sert.test'](S(), { qonun: 'konst', token: A.token });
  ok(t.ok && t.id, 'test boshlandi ' + JSON.stringify(t).slice(0, 80));
  const U = JSON.parse(D.prepare('SELECT savollar FROM sert_urinish WHERE id = ?').get(t.id).savollar);
  const jav = U.map(([, ix], i) => (i === 0 ? ix.indexOf(0) : i < 4 ? ix.findIndex(x => x !== 0) : null)); // 1 to'g'ri, 3 xato, qolgani javobsiz
  yozuv = 0;
  await PUBLIC_SERT['sert.finish'](S(), { id: t.id, token: A.token, javoblar: jav });
  const B = await kv(XKS(1));
  teng(
    Object.keys(B).sort(),
    U.slice(1, 4)
      .map(x => String(x[0]))
      .sort(),
    'faqat xato javoblar navbatda (javobsizi emas)',
  );
  const bugun = await PUBLIC_SERT['sert.xk'](S(), { token: A.token });
  ok(bugun.qs.length > 0, 'muddat kelmagan — oxirgi testlardagi xatolar (avvalgidek)');
  for (const k in B) B[k][1] -= DAY;
  B[999999] = [0, 1, 9]; // bazada yo'q savol
  await S().set(XKS(1), B);
  const nv = await PUBLIC_SERT['sert.xk'](S(), { token: A.token });
  teng(
    nv.qs.map(q => q.id.slice(1)).sort(),
    Object.keys(B)
      .filter(k => k !== '999999')
      .sort(),
    'sert.xk navbatdan',
  );
  ok(!(await kv(XKS(1)))[999999], 'bazadan ketgan savol navbatdan tozalandi');
  const uy = await PUBLIC_V33['v33.home'](S(), { stok: A.stok });
  ok(uy.xk.sert === 3, 'v33.home: sertifikat takrori 3 ta');
  const r = await PUBLIC_V33['xk.ans'](S(), {
    token: A.token,
    bank: 'sert',
    res: [
      ...nv.qs.map((q, i) => ({ id: q.id, ok: i ? 1 : 0 })),
      { id: 's424242', ok: 0 },
      { id: "s1' OR 1", ok: 0 },
      null,
    ],
  });
  ok(r.ok && r.due === 0 && r.total === 3, 'javoblar yozildi, begona id rad: ' + JSON.stringify(r));
  const B2 = await kv(XKS(1));
  teng(
    nv.qs.map(q => B2[q.id.slice(1)][0]),
    [0, 1, 1],
    'xato — 1 kun, to‘g‘ri — 3 kun',
  );
  const yangi = L.find(id => !B2[id]);
  ok(
    (await PUBLIC_V33['xk.ans'](S(), { token: A.token, bank: 'sert', res: [{ id: 's' + yangi, ok: 0 }] })).total === 4,
    'boshqa rejimdagi xato ham qo‘shiladi',
  );
  ok(
    (await PUBLIC_V33['xk.ans'](S(), { bank: 'sert', res: [{ id: 's' + yangi, ok: 0 }] })).err === 'auth',
    'mehmon — yozilmaydi',
  );
  ok((await sertYoz(S(), 0, [{ id: 1, ok: 0 }])) === null, 'tg yo‘q');
}

// ---------- haftalik guruh ligasi ----------
{
  const lg = (o, b = {}) => PUBLIC_GLIGA['liga.hafta'](S(), { stok: o.stok, ...b });
  teng(await lg(A), { ok: 1, guruhlar: [] }, 'guruh ham, do‘st ham yo‘q — liga yo‘q');
  ok((await PUBLIC_GLIGA['liga.hafta'](S(), {})).err === 'auth', 'mehmon');
  const B = await odam(2, 'Boriyev Bobur'),
    C = await odam(3, 'Karimova Dilnoza'),
    E = await odam(4, 'Begona Odam');
  const h = weekStart();
  D.exec('DELETE FROM act');
  faol(A.pk, h, 20, 7);
  faol(B.pk, h, 20, 11);
  D.prepare('INSERT INTO mem (pk, tg, fan, name, ts) VALUES (?, 2, ?, ?, 1)').run('u:2:dhn', 'dhn', 'Boriyev Bobur');
  faol('u:2:dhn', h, 5, 4); // ikkinchi fan profili ham shu odamga
  faol(C.pk, dayTK(Date.parse(h) - DAY), 50, 50); // o'tgan hafta
  faol(E.pk, h, 90, 90);
  const s = S();
  await s.set('cls_sinf0001', { id: 'sinf0001', tg: 900, nom: 'JH 104', on: 1, kod: 'abcdef' });
  await s.set(
    'clsm_sinf0001',
    [1, 2, 3].map(tg => ({ tg, ts: 1 })),
  );
  for (const tg of [1, 2, 3]) await s.set('clsj_' + tg, ['sinf0001']);
  const r = await lg(A);
  teng(
    r.list.map(x => [x.orin, x.nom, x.xp, x.men]),
    [
      [1, 'Bobur Boriyev', 30, 0],
      [2, 'Anvar Aliyev', 14, 1],
    ],
    'hafta boshidan, XP = 2 × to‘g‘ri, hamma fan birga',
  );
  ok(r.guruhlar[0].nom === 'JH 104', 'guruh nomi');
  ok(!/"(tg|pk|tgs)"|u:\d/.test(JSON.stringify(r)), 'tg va pk mijozga chiqmaydi');
  const c = await lg(C);
  teng(c.list.at(-1), { orin: 3, nom: 'Dilnoza Karimova', xp: 0, men: 1 }, 'o‘zi 0 XP bilan ham ko‘rinadi');
  teng(await PUBLIC_GLIGA['liga.hafta'](S(), { token: A.token }), r, 'token bilan ham o‘sha ro‘yxat');
  // a'zo emas
  teng(await lg(E, { id: 'sinf0001' }), { ok: 1, guruhlar: [] }, 'begona — id yuborsa ham ko‘rmaydi');
  await s.set('clsj_4', ['sinf0001']); // o'z ro'yxatida bor, lekin guruh a'zolari orasida yo'q (chiqarilgan)
  teng(await lg(E), { ok: 1, guruhlar: [] }, 'chiqarilgan talaba ko‘rmaydi');
  ok((await lg(A, { id: 'boshqa01' })).err === 'azo', 'a’zo bo‘lmagan guruh');
  // yopilgan guruh
  await s.set('cls_sinf0001', { id: 'sinf0001', tg: 900, nom: 'JH 104', on: 0 });
  teng((await lg(A)).guruhlar, [], 'yopilgan guruh — liga yo‘q');
  // do'stlar (guruhsizga)
  D.prepare("INSERT INTO duel (id, a, b, qids, st, ts) VALUES ('d1', ?, ?, '[]', 'done', ?)").run(
    A.pk,
    E.pk,
    Date.now(),
  );
  const d = await lg(A);
  teng(
    [d.guruhlar.map(x => x.id), d.list.map(x => x.nom)],
    [['dost'], ['Begona Odam', 'Anvar Aliyev']],
    'guruhsizga — do‘stlar ligasi',
  );
  // seminar guruhi
  D.exec("UPDATE mem SET gr = '104' WHERE tg IN (1, 3)");
  const g = await lg(A);
  ok(g.guruhlar.length === 1 && g.id === 'g104' && g.list.length === 1, 'seminar guruhi: ' + JSON.stringify(g));
}
console.log('takror.unit: ' + n + ' ta tekshiruv o‘tdi');
