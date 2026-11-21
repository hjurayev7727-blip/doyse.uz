// admin.doyse.uz kirishi (serversiz): node --import ./test/_cfstub.mjs test/admingw.unit.mjs
import { adminCall, adminOf, verifyAccess } from '../src/admingw.mjs';
let pass = 0;
const fails = [];
const ok = (c, m) => (c ? pass++ : fails.push(m));
const b64u = u8 =>
  btoa(String.fromCharCode(...u8))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
const enc = o => b64u(new TextEncoder().encode(JSON.stringify(o)));
const gen = () =>
  crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['sign', 'verify'],
  );
const kp = await gen(),
  other = await gen();
const jwk = { ...(await crypto.subtle.exportKey('jwk', kp.publicKey)), kid: 'k1' };
const sign = async (pl, key = kp.privateKey) => {
  const h = enc({ alg: 'RS256', kid: 'k1' }),
    p = enc(pl);
  return `${h}.${p}.${b64u(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(`${h}.${p}`))))}`;
};
const TEAM = 'doyse.cloudflareaccess.com',
  AUD = 'aud1',
  T = Math.floor(Date.now() / 1000);
const base = { iss: `https://${TEAM}`, aud: [AUD], exp: T + 60, email: 'Egasi@Doyse.uz' };

ok((await verifyAccess(await sign(base), TEAM, AUD, [jwk], T))?.email === 'Egasi@Doyse.uz', "to'g'ri JWT");
ok(!(await verifyAccess(await sign({ ...base, aud: ['boshqa'] }), TEAM, AUD, [jwk], T)), 'boshqa aud rad');
ok(
  !(await verifyAccess(await sign({ ...base, iss: 'https://evil.cloudflareaccess.com' }), TEAM, AUD, [jwk], T)),
  'begona iss rad',
);
ok(!(await verifyAccess(await sign({ ...base, exp: T - 1 }), TEAM, AUD, [jwk], T)), 'eskirgan rad');
ok(!(await verifyAccess(await sign(base, other.privateKey), TEAM, AUD, [jwk], T)), 'soxta imzo rad');
ok(
  !(await verifyAccess(await sign(base), TEAM, '', [jwk], T)) && !(await verifyAccess('a.b', TEAM, AUD, [jwk], T)),
  'sozlanmagan / buzuq rad',
);

const env = {
  CF_ACCESS_TEAM_DOMAIN: TEAM,
  CF_ACCESS_AUD_ADMIN: AUD,
  ADMIN_EMAILS: 'egasi@doyse.uz=1912830573,boshqa@x.uz=5',
  SAYT_ADMINS: '1912830573',
};
ok(adminOf(env, 'EGASI@doyse.uz')?.tg === 1912830573, 'email → tg');
ok(!adminOf(env, 'boshqa@x.uz') && !adminOf(env, 'begona@x.uz'), "SAYT_ADMINS da yo'q / ro'yxatda yo'q — rad");

// S va ADMIN o'rinbosarlari: jurnal yozuvlari kv ga
const kv = [];
const S = {
  env,
  later: p => p,
  db: {
    prepare: q => ({
      bind: (...v) => ({
        run: async () => {
          if (q.startsWith('INSERT')) kv.push([v[0], JSON.parse(v[1])]);
        },
        all: async () => ({
          results: kv
            .filter(([k]) => k.startsWith('aj_'))
            .reverse()
            .map(([k, v]) => ({ k, v: JSON.stringify(v) })),
        }),
      }),
    }),
  },
};
const seen = [];
const ADMIN = {
  'pay.list': async (S, b) => (seen.push(b), { ok: 1, list: [] }),
  'sub.grant': async (S, b) => (seen.push(b), { ok: 1 }),
};
const call = async (body, tok) =>
  adminCall(
    S,
    new Request('https://x/api/admin/call', {
      method: 'POST',
      headers: tok ? { 'cf-access-jwt-assertion': tok } : {},
      body: JSON.stringify(body),
    }),
    ADMIN,
    { keys: [jwk] },
  );
const tok = await sign({ ...base, email: 'egasi@doyse.uz' });
ok((await call({ a: 'pay.list' }))?.err === 'auth', 'tokensiz rad');
ok((await call({ a: 'pay.list' }, await sign({ ...base, email: 'begona@x.uz' })))?.err === 'auth', 'begona email rad');
ok((await call({ a: 'adm.whoami' }, tok))?.tg === 1912830573, 'whoami');
ok((await call({ a: 'yoq.amal' }, tok))?.err === 'unknown', "noma'lum amal");
await call({ a: 'pay.list', p: { status: 'pending', _au: { admin: 0 } } }, tok);
ok(
  seen[0]?._au?.email === undefined && seen[0]?._au?.admin === 1 && seen[0].status === 'pending',
  '_au mijozdan emas, gatewaydan',
);
ok(!kv.some(([k]) => k.startsWith('aj_')), "o'qish amali jurnalga yozilmaydi");
ADMIN['teacher.daily'] = async () => ({ ok: 1, msgs: [] });
await call({ a: 'teacher.daily', p: {} }, tok);
ok(!kv.some(([k]) => k.startsWith('aj_')), "ko'rish rejimi (teacher.daily send siz) jurnalga yozilmaydi");
await call(
  { a: 'sub.grant', p: { pk: 'a:1:Ali', days: 30 }, j: { before: { until: null }, after: { days: 30 } } },
  tok,
);
const j = kv.find(([k]) => k.startsWith('aj_'))?.[1];
ok(
  j?.a === 'sub.grant' &&
    j.who.email === 'egasi@doyse.uz' &&
    j.who.tg === 1912830573 &&
    j.p.days === 30 &&
    j.j.after.days === 30 &&
    j.ok === 1 &&
    j.side === 'doyse',
  'yozuv amali jurnalda: kim, nima, oldin/keyin',
);
await call({ a: 'adm.jlog', p: { a: 'grantPremium', p: { user: 'u1', days: 7 }, ok: 1 }, j: { n: 1 } }, tok);
const jl = (await call({ a: 'adm.journal' }, tok)).list;
ok(jl.length === 2 && jl.some(x => x.side === 'aplus' && x.a === 'grantPremium'), 'A+ amali ham umumiy jurnalda');
{
  const dv = h =>
    adminCall(
      { ...S, env: { ...env, ...h.env } },
      new Request('https://x/api/admin/call', {
        method: 'POST',
        headers: { 'x-admin-dev': '1' },
        body: '{"a":"adm.whoami"}',
      }),
      ADMIN,
      { keys: [jwk] },
    );
  ok(
    (await dv({ env: { DEV_ROLES: '1', APP_URL: 'http://localhost:8828' } }))?.email === 'dev@localhost',
    'lokal dev kirish',
  );
  ok(
    (await dv({ env: { DEV_ROLES: '1', APP_URL: 'https://doyse.uz' } }))?.err === 'auth' &&
      (await dv({ env: { APP_URL: 'http://localhost:8828' } }))?.err === 'auth',
    'dev: prod APP_URL yoki DEV_ROLES siz — rad',
  );
}
// o'qish amallari — haqiqiy SQL (node:sqlite, D1 o'rinbosari)
{
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE tg_user (tg INTEGER PRIMARY KEY, r TEXT, name TEXT, pk TEXT, st TEXT, ts INTEGER, seen INTEGER, blocked INTEGER DEFAULT 0);
    CREATE TABLE mem (pk TEXT PRIMARY KEY, tg INTEGER, gr TEXT); CREATE TABLE sub (pk TEXT PRIMARY KEY, until INTEGER);
    CREATE TABLE pay (id TEXT PRIMARY KEY, pk TEXT, gr TEXT, name TEXT, method TEXT DEFAULT 'payme', amount INTEGER, days INTEGER, status TEXT, ts INTEGER, done INTEGER); CREATE TABLE kv (k TEXT PRIMARY KEY, v TEXT);
    CREATE TABLE act (pk TEXT, day TEXT, n INTEGER, PRIMARY KEY (pk, day));`);
  const N = Date.now();
  db.exec(`INSERT INTO tg_user VALUES (1912830573,'s','Sardor Karimov','a:101:Sardor','ok',${N},${N},0),(5,'s','Ali_%','a:102:Ali','ok',${Math.floor(N / 1000) - 86400 * 40},${N},0);
    INSERT INTO mem VALUES ('a:101:Sardor',1912830573,'101'),('b:dhn:Sardor',1912830573,'dhn');
    INSERT INTO sub VALUES ('b:dhn:Sardor',${N + 864e5}); INSERT INTO pay (id, pk, amount, status, ts, done) VALUES ('p1','a:101:Sardor',99000,'paid',${N},${N}),('p2','a:102:Ali',5,'pending',${N},null);
    INSERT INTO kv VALUES ('groups','["101","102","dhn"]');`);
  const D1 = {
    prepare: q => {
      const st = db.prepare(q);
      let v = [];
      const o = {
        bind: (...a) => ((v = a), o),
        first: async () => st.get(...v) ?? null,
        all: async () => ({ results: st.all(...v) }),
        run: async () => st.run(...v),
      };
      return o;
    },
  };
  const S2 = {
    env,
    later: p => p,
    db: D1,
    get: async (k, d) => {
      const r = db.prepare('SELECT v FROM kv WHERE k = ?').get(k);
      return r ? JSON.parse(r.v) : d;
    },
  };
  const rd = (a, p) =>
    adminCall(
      S2,
      new Request('https://x/api/admin/call', {
        method: 'POST',
        headers: { 'cf-access-jwt-assertion': tok },
        body: JSON.stringify({ a, p }),
      }),
      ADMIN,
      { keys: [jwk] },
    );
  const o = await rd('adm.overview');
  ok(
    o.users_total === 2 &&
      o.users_new_today === 1 &&
      o.premium_active === 1 &&
      o.payments_month_uzs === 99000 &&
      o.payments_month_n === 1 &&
      o.groups_active === 3,
    'adm.overview: ' + JSON.stringify(o),
  );
  ok(
    (await rd('adm.users', { q: 'sard' })).list[0]?.tg === 1912830573 &&
      (await rd('adm.users', { tg: 5 })).list.length === 1,
    'adm.users: ism va tg',
  );
  // 16.11 audit: prefiks qidiruv (indeksli) — so'z o'rtasidan emas
  ok(
    (await rd('adm.users', { q: 'ali_%' })).list.length === 1 &&
      (await rd('adm.users', { q: 'A_' })).list.length === 0 &&
      (await rd('adm.users', { q: 'karimov' })).list.length === 0 &&
      (await rd('adm.users', { q: 'a' })).list.length === 0,
    "adm.users: % va _ oddiy belgi, prefiks, 1 harf — bo'sh",
  );
  const u = (await rd('adm.user', { tg: 1912830573 })).user;
  ok(
    u.tarif === 'premium' && u.groups.length === 2 && u.payments[0]?.amount_uzs === 99000 && u.rol === 'talaba',
    'adm.user: ' + JSON.stringify(u),
  );
  ok(
    (await rd('adm.user', { tg: 77 })).user === null && (await rd('adm.user', { tg: 'x' })).err === 'tg',
    "adm.user: yo'q / noto'g'ri tg",
  );
  ok(!(await rd('adm.users', { q: 'sard' })).list.some(x => x.phone), "qidiruvda telefon yo'q");
  // v2: bosh sahifa, navbat, guruhlar, karta kengaytmasi
  {
    const { dayTK } = await import('../src/util.mjs'),
      D = 864e5,
      d = dayTK(N),
      y = dayTK(N - D);
    db.exec(`INSERT INTO pay (id, pk, gr, name, method, amount, days, status, ts, done) VALUES
      ('p3','a:101:Sardor','101','Sardor','manual',50000,30,'paid',${N - D},${N - D}),('p4','x','101','X','admin',0,30,'paid',${N},${N}),
      ('p5','x','ak','X','payme',70000,0,'paid',${N},${N}),('p6','a:101:Sardor','101','Sardor','manual',99000,30,'pending',${N},null),
      ('p7','a:101:Sardor','101','Sardor','manual',99000,30,'cancel',${N - 2 * D},${N - 2 * D});
      INSERT INTO act VALUES ('a:101:Sardor','${d}',5),('b:dhn:Sardor','${d}',2),('a:102:Ali','${y}',1);
      INSERT INTO kv VALUES ('pf_p6','["f1","f2"]'),('gj_q1','{"id":"q1","pk":"a:101:Sardor","tg":1912830573,"name":"Sardor","gr":"101","ts":1}'),
        ('tq_7','{"tg":7,"name":"Ustoz","tel":"+998901234567","ts":2}'),('akr_7_A','{"id":"A","tg":7,"st":"new","ts":3}'),('akr_7_B','{"id":"B","tg":7,"st":"done","ts":4}');`);
    const h = await rd('adm.home');
    ok(
      h.rev === 99000 &&
        h.rev_y === 50000 &&
        h.new === 1 &&
        h.active === 2 &&
        h.active_y === 1 &&
        h.rev14.length === 14 &&
        h.rev14[13].d === d &&
        h.rev14[13].s === 99000 &&
        h.rev14[12].s === 50000,
      "adm.home: sovg'a/Akademiya kirmaydi, kecha alohida: " + JSON.stringify(h),
    );
    const q = await rd('adm.queue');
    ok(
      q.pays.length === 1 &&
        q.pays[0].id === 'p6' &&
        q.pays[0].photos === 2 &&
        q.hist.some(x => x.status === 'cancel' && x.n === 1),
      'adm.queue: chek, rasm soni, tarix',
    );
    ok(
      q.jreq[0]?.id === 'q1' && q.tq[0]?.tel === '+··········67' && q.ak.length === 1,
      "adm.queue: so'rov, ariza (telefon yashirin), Akademiya: " + JSON.stringify(q.tq[0]),
    );
    ok((await rd('adm.groups')).list.join() === '101,102,dhn', 'adm.groups');
    const u2 = (await rd('adm.user', { tg: 1912830573 })).user;
    ok(
      u2.pks.length === 2 &&
        u2.groups.find(g => g.id === '101')?.pk === 'a:101:Sardor' &&
        u2.act14.at(-1).n === 7 &&
        u2.payments.some(p => p.method === 'manual'),
      'adm.user: pk, faollik, usul',
    );
    ok(!kv.some(([k]) => /adm\.(home|queue)/.test(k)), "o'qishlar jurnalga yozilmaydi");
  }
  // fan nomi: kv fanlar ustidan, jurnal oldin/keyin bilan
  const DEF = { jh: 'Jinoyat huquqi', dhn: 'Davlat va huquq nazariyasi' };
  ADMIN['fan.st'] = async S => {
    const o = (await S.get('fanlar')) || {};
    return { ok: 1, list: Object.entries(DEF).map(([id, n]) => ({ id, n: o[id]?.n || n, st: o[id]?.st || 'open' })) };
  };
  const set = (k, v) => db.prepare('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)').run(k, JSON.stringify(v));
  S2.set = async (k, v) => set(k, v);
  set('fanlar', { jh: { st: 'open' } });
  ok(
    (await rd('adm.fan.name', { id: 'jh', n: '  Jinoyat   huquqi (umumiy) ' })).n === 'Jinoyat huquqi (umumiy)',
    'fan nomi yangilandi',
  );
  ok((await S2.get('fanlar')).jh.st === 'open', 'fan holati saqlanib qoldi');
  const fj = db
    .prepare("SELECT v FROM kv WHERE k LIKE 'aj_%'")
    .all()
    .map(x => JSON.parse(x.v))
    .find(x => x.a === 'adm.fan.name');
  ok(
    fj.a === 'adm.fan.name' && fj.j.before === 'Jinoyat huquqi' && fj.j.after === 'Jinoyat huquqi (umumiy)',
    'fan nomi jurnalda: ' + JSON.stringify(fj.j),
  );
  ok((await rd('adm.fan.name', { id: 'jh', n: '' })).n === 'Jinoyat huquqi', "bo'sh — asl nom");
  // bot matni: saqlash, jurnal, asl holiga qaytarish, buzilgan matn rad
  const { t: tt, botDefaults } = await import('../src/i18n.mjs');
  ok(
    (await rd('adm.bot.set', { lang: 'uz', k: 'menu', v: '📋 Yangi' })).cur === '📋 Yangi' &&
      tt('uz', 'menu') === '📋 Yangi',
    'bot matni saqlandi va darhol ishlaydi',
  );
  ok(
    /o'rinbosar/.test((await rd('adm.bot.set', { lang: 'uz', k: 'done', v: 'faqat {n}' })).err),
    "buzilgan o'rinbosar saqlanmaydi",
  );
  const bj = db
    .prepare("SELECT v FROM kv WHERE k LIKE 'aj_%' ORDER BY k DESC")
    .all()
    .map(x => JSON.parse(x.v))
    .find(x => x.a === 'adm.bot.set'); // bir ms da ikki yozuv — kalit tartibi tasodifiy
  ok(
    bj.a === 'adm.bot.set' && bj.j.before === '(asl matn)' && bj.j.after === '📋 Yangi',
    'bot matni jurnalda: ' + JSON.stringify(bj.j),
  );
  ok(
    (await rd('adm.bot.set', { lang: 'uz', k: 'menu', v: '' })).cur === null &&
      tt('uz', 'menu') === botDefaults().uz.menu,
    'asl holiga qaytarish',
  );
  ok(
    (await rd('adm.bot.list')).list.some(x => x.k === 'menu' && x.uz.def === botDefaults().uz.menu),
    "ro'yxat: asl va joriy",
  );
  ok(
    (await rd('adm.fan.name', { id: 'yoq', n: 'X Y' })).err === 'fan' &&
      (await rd('adm.fan.name', { id: 'jh', n: 'x' })).err === 'n',
    "noto'g'ri fan / juda qisqa nom — rad",
  );
}
console.log(`admingw.unit: ${pass} o'tdi, ${fails.length} yiqildi`);
if (fails.length) {
  console.log(fails.join('\n'));
  process.exit(1);
}
