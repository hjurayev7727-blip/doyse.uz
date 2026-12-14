// Soxta API uchun HAQIQIY jonli xona (14.12, N/B-tur): apps/api/src/sayt3.mjs amallari xotiradagi SQLite bazada ishlaydi,
// o'yinchilar — botlar (qo'shiladi va tasodifiy javob beradi). Brauzerdagi token (dy_web) → sinov foydalanuvchisi.
// Botlar soni: JONLI_BOT (standart 14); javob tezligi tasodifiy.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
const API = new URL('../../api/', import.meta.url);
const { Store } = await import(new URL('src/store.mjs', API));
const { sha } = await import(new URL('src/util.mjs', API));
const { PUBLIC_SAYT3: P3 } = await import(new URL('src/sayt3.mjs', API));

const D = new DatabaseSync(':memory:');
D.exec(readFileSync(new URL('schema.sql', API), 'utf8'));
D.exec('CREATE TABLE IF NOT EXISTS tg_user (tg INTEGER PRIMARY KEY, r TEXT, lang TEXT, phone TEXT, st TEXT, tmp TEXT, opt TEXT, ts INTEGER, seen INTEGER, blocked INTEGER DEFAULT 0, pk TEXT, gr TEXT, name TEXT)');
function stmt(q) {
  const st = D.prepare(q);
  let a = [];
  const o = {
    bind: (...x) => ((a = x), o),
    run: async () => ({ meta: { changes: Number(st.run(...a).changes) } }),
    first: async () => st.get(...a) ?? null,
    all: async () => ({ results: st.all(...a), meta: {} }),
  };
  return o;
}
const db = { prepare: stmt, batch: async list => Promise.all(list.map(s => s.all())) };
const ENV = { APP_URL: 'http://local', JONLI_MEHMON: '1' };
const mkS = () => new Store(db, ENV);
const put = (k, v) => D.prepare('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)').run(k, JSON.stringify(v));
let TG = 7000;
const FOYD = new Map(); // brauzer tokeni → stok
async function foydalanuvchi(nom, kalit) {
  if (kalit && FOYD.has(kalit)) return FOYD.get(kalit);
  const tg = ++TG,
    pk = 'u:' + tg + ':jh',
    tok = ('t' + tg).padEnd(32, 'x');
  D.prepare('INSERT INTO mem (pk, tg, fan, gr, name, ts) VALUES (?, ?, ?, ?, ?, ?)').run(pk, tg, 'jh', null, nom, Date.now());
  D.prepare("INSERT INTO tg_user (tg, r, lang, st, pk, blocked) VALUES (?, 's', 'uz', 'ok', ?, 0)").run(tg, pk);
  put('sk_' + (await sha(tok)), { tg, pk, gr: 'MEHMON', name: nom, exp: Date.now() + 864e5 });
  if (kalit) FOYD.set(kalit, tok);
  return tok;
}

const ISM = ['Jasur T.', 'Malika R.', 'Sardor', 'Bekzod', 'Dilnoza A.', 'Aziz', 'Madina', 'Shahzod', 'Nilufar', 'Otabek', 'Kamola', 'Javohir', 'Sevara', 'Bobur', 'Zarina', 'Umid', 'Feruza', 'Doniyor', 'Laylo', 'Ulug‘bek'];
const BOT = Number(process.env.JONLI_BOT ?? 14);
const XONALAR = new Set();
async function botlar(code) {
  if (XONALAR.has(code)) return;
  XONALAR.add(code);
  const B = [];
  for (let k = 0; k < BOT; k++) {
    setTimeout(async () => {
      const stok = await foydalanuvchi(ISM[k % ISM.length]);
      const j = await P3['live.join'](mkS(), { stok, code });
      if (j.ok) B.push({ pid: j.pid, aql: 0.35 + Math.random() * 0.6, tez: 1500 + Math.random() * 7000, i: -2 });
    }, 900 + k * 650);
  }
  const t = setInterval(async () => {
    for (const b of B) {
      const s = await P3['live.state'](mkS(), { code, pid: b.pid });
      if (s.err || s.ph === 'end') return clearInterval(t);
      if (s.ph !== 'q' || !s.q || s.me?.a != null || s.me?.fin) continue;
      const kalit = s.i + ':' + (s.q.q || '');
      if (b.i === kalit) continue;
      if (!b.kut) b.kut = Date.now() + b.tez * (0.6 + Math.random());
      if (Date.now() < b.kut) continue;
      b.kut = 0;
      b.i = kalit;
      const ok = Math.random() < b.aql;
      const q = s.q;
      const ko = s.me?.ko;
      let javob;
      if (q.len) javob = { w: ok ? 'X'.repeat(q.len) : 'yoq' };
      else if (q.tur === 'sl') javob = { v: Math.round(q.mn + Math.random() * (q.mx - q.mn)) };
      else if (q.tur === 'tr') javob = { ord: q.o.map((_, k) => k).sort(() => Math.random() - 0.5) };
      else if (q.tur === 'bu') javob = { txt: ['Adolat', 'Qonun', 'Huquq', 'Tenglik', 'Erkinlik', 'Javobgarlik'][Math.floor(Math.random() * 6)] };
      else {
        const v = (ko || q.o.map((_, k) => k)).filter(k => !(s.cut || []).includes(k));
        javob = { j: v[Math.floor(Math.random() * v.length)] };
      }
      await P3['live.ans'](mkS(), { code, pid: b.pid, ...javob });
    }
  }, 500);
}

export const AMALLAR = new Set(Object.keys(P3).filter(k => /^(web\.)?live\./.test(k)));
export async function jonliAmal(j) {
  const b = { ...j };
  if (b.token) {
    b.stok = await foydalanuvchi(b.token === 'SOXTA' ? 'Ustoz Sinov' : 'O‘quvchi ' + b.token.slice(-2), b.token);
    delete b.token;
  }
  const r = await P3[j.a](mkS(), b);
  if (j.a === 'web.live.new' && r.ok && BOT) botlar(r.code);
  return r;
}
