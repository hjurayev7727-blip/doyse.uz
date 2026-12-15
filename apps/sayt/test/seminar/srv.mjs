// Haqiqiy worker (apps/api/src/index.mjs) xotiradagi sqlite ustida; tarmoq va port yo'q.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { createRequire } from 'node:module';
const R = process.env.ILDIZ || new URL('../../../..', import.meta.url).pathname.replace(/\/$/, '');
const imp = f => import('file://' + encodeURI(R + f));
const D = new DatabaseSync(':memory:');
D.exec(readFileSync(R + '/apps/api/schema.sql', 'utf8'));
D.exec(
  'CREATE TABLE IF NOT EXISTS tg_user (tg INTEGER PRIMARY KEY, r TEXT, lang TEXT, phone TEXT, st TEXT, tmp TEXT, opt TEXT, ts INTEGER, seen INTEGER, blocked INTEGER DEFAULT 0, pk TEXT, gr TEXT, name TEXT)',
);
export const KECH = Number(process.env.KECH ?? 25); // D1 kechikishi (ms): parallel yozuvlar poygasi ko'rinsin
const kut = () => new Promise(r => setTimeout(r, KECH * (0.5 + Math.random())));
const prepare = q => {
  let st,
    a = [];
  const S = () => (st ||= D.prepare(q));
  const o = {
    bind: (...x) => ((a = x.map(v => (v === undefined ? null : v === true ? 1 : v === false ? 0 : v))), o),
    _r: () => {
      const r = S().all(...a);
      return { results: r, meta: { changes: 0, rows_read: r.length } };
    },
    run: async () => (await kut(), { meta: { changes: Number(S().run(...a).changes) } }),
    first: async c => (await kut(), (c ? S().get(...a)?.[c] : S().get(...a)) ?? null),
    all: async () => (await kut(), o._r()),
    raw: async () =>
      S()
        .all(...a)
        .map(Object.values),
  };
  return o;
};
export const db = {
  prepare,
  batch: async L => {
    await kut();
    return L.map(s => s._r());
  },
  exec: async q => D.exec(q),
};
export const env = {
  DB: db,
  APP_URL: process.env.AI === '1' ? 'https://sinov.doyse.uz' : 'https://doyse.uz',
  ...(process.env.AI === '1' ? { AI_ON: '1', AI_MOCK: '1' } : {}),
};
globalThis.caches = { default: { match: async () => undefined, put: async () => {}, delete: async () => {} } };
globalThis.__once38 = globalThis.__chs2911 = globalThis.__ch2911 = 1; // e'lonlar sinovda yurmaydi
globalThis.fetch = async () => {
  throw new Error('tarmoq yopiq');
};
const W = (await imp('/apps/api/src/index.mjs')).default;
export const { Store } = await imp('/apps/api/src/store.mjs');
export const { session } = await imp('/apps/api/src/sayt.mjs');
export const mkS = () => new Store(db, env);
export const stat = { n: 0, a: {}, slow: {}, err: {} };
const ctx = { waitUntil: p => p?.catch?.(() => {}) };
export async function so(method, url, body, ip = '10.0.0.1') {
  const h = { 'Content-Type': 'application/json', Origin: 'https://doyse.uz', 'CF-Connecting-IP': ip };
  const r = await W.fetch(new Request(url, { method, headers: h, ...(method === 'POST' ? { body } : {}) }), env, ctx);
  const t = Buffer.from(await r.arrayBuffer());
  stat.n++;
  if (method === 'POST') {
    const a = JSON.parse(body).a;
    stat.a[a] = (stat.a[a] || 0) + 1;
    try {
      const e = JSON.parse(t).err;
      if (e)
        (e === 'slow' ? stat.slow : stat.err)[a + (e === 'slow' ? '' : ':' + e)] =
          ((e === 'slow' ? stat.slow : stat.err)[a + (e === 'slow' ? '' : ':' + e)] || 0) + 1;
    } catch {}
  }
  if (method === 'POST' && /"live.ans"/.test(body)) {
    try {
      const b = JSON.parse(body);
      globalThis.ANS?.(b.pid, JSON.parse(t));
    } catch {}
  }
  return { status: r.status, headers: Object.fromEntries(r.headers), body: t };
}
export const amal = async (a, o = {}, ip) =>
  JSON.parse((await so('POST', 'https://doyse.uz/api', JSON.stringify({ a, ...o }), ip)).body);
const T = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
};
const DIST = process.env.DIST || R + '/apps/sayt/dist',
  M = new Map();
const { chromium } = createRequire(R + '/apps/sayt/package.json')('playwright-core');
const BB = [];
// Linux (CI): bitta brauzer, har telefon — alohida kontekst. Mac sandbox'ida BAYROQ va CHROME bilan har telefonga o'z brauzeri.
const ochBr = async () => {
  const b = await chromium.launch({
    ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}),
    args: (process.env.BAYROQ || '--disable-gpu').split(' '),
  });
  BB.push(b);
  return b;
};
let bitta;
export const brauzer = () => (process.env.BAYROQ ? ochBr() : (bitta ||= ochBr()));
export const yop = async () => {
  await Promise.all(BB.map(b => Promise.race([b.close().catch(() => {}), new Promise(r => setTimeout(r, 6000))])));
};
export const xato = [];
// majburan o'ldirish sandbox'da taqiqlangan (EPERM) — har holda o'zi yopilsin, aks holda brauzerlar yig'ilib qoladi
for (const g of ['SIGTERM', 'SIGINT', 'SIGHUP', 'uncaughtException', 'unhandledRejection'])
  process.on(g, async e => {
    if (e?.stack) console.log('YIQILDI', e.stack.slice(0, 400));
    await Promise.race([yop(), new Promise(r => setTimeout(r, 8000))]);
    process.exit(1);
  });
export async function oyna(b, { w = 390, h = 844, token, ip, nom = '', dsf = 1, mobil = true, aniq, net = 0 } = {}) {
  const c = await b.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: dsf,
    isMobile: mobil,
    hasTouch: mobil,
  });
  await c.addInitScript(
    ([t]) => {
      if (t) localStorage.setItem('dy_web', t);
    },
    [token],
  );
  const hol = { uzuq: false, net };
  await c.route('**/*', async r => {
    const q = r.request(),
      u = new URL(q.url());
    if (hol.uzuq || !/doyse\.uz$/.test(u.hostname)) return r.abort().catch(() => {});
    if (hol.net) await new Promise(z => setTimeout(z, hol.net * (0.6 + Math.random() * 0.9)));
    if (u.pathname.startsWith('/api'))
      return so(q.method(), q.url(), q.postData(), ip)
        .then(
          x => r.fulfill(x),
          e => (xato.push(nom + ' API ' + e.stack), r.abort()),
        )
        .catch(() => {});
    let f = join(DIST, decodeURIComponent(u.pathname));
    if (!M.has(f)) {
      let g = f;
      if (!existsSync(g) || !statSync(g).isFile()) g = join(DIST, 'index.html');
      M.set(f, {
        status: 200,
        headers: { 'content-type': T[extname(g)] || 'application/octet-stream', 'cache-control': 'max-age=999' },
        body: readFileSync(g),
      });
    }
    return r.fulfill(M.get(f)).catch(() => {});
  });
  const p = await c.newPage();
  p.hol = hol;
  p.nom = nom;
  p.on('pageerror', e => xato.push(nom + ' ' + e.message));
  p.on(
    'console',
    m => m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text()) && xato.push(nom + ' ' + m.text()),
  );
  p.och = (y, ms = 500) => p.goto('https://doyse.uz' + y, { waitUntil: 'load' }).then(() => p.waitForTimeout(ms));
  return p;
}
