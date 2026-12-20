// doyse.uz o'yin platformasi (08.11.2026, docs/QARORLAR-SAYT-v2.md 47–54): katalog, o'yin, Telegram orqali kirish, natija.
// Bank butunligicha chiqarilmaydi: har o'yin chaqiruvida mavzudan tasodifiy 8–10 element beriladi (javob bilan — darhol izoh uchun).
// kv: wl_<kod> — kirish so'rovi (5 daqiqa), ws_<token> — sayt sessiyasi (30 kun), wr_<tg> — oxirgi 30 natija, wb_<tg> — har mashqning eng yaxshi natijasi.
import { arenaOfFan } from './arena.mjs';
import { TOPICS } from './game.mjs';
import { OYIN } from './oyin_data.mjs';
import { BAZA, onBaza, yangiKod } from './baza.mjs';
import { FAN_DEF, enrollments, useEnroll, webJoin, fanList } from './fan.mjs';
import { getUser, learner } from './tg.mjs';
import { memByTg } from './mem.mjs';
import { addAct } from './engage.mjs';
import { now, sha, kvUpdate, safeEq } from './util.mjs';
import { onPlay, ugPremium, premiumOwn, premiumTgP } from './sayt3.mjs';
import { extPrem } from './premium.mjs'; // 14.11 kirish qoidasi: web.fans da VIP holati (sayt «harakat» yordamchisi uchun)
import { rl } from './sayt4.mjs';
import { obGet } from './onboard.mjs';
import { fioClean, fioDone, fioSet, fioUsed, nameOfTg } from './fio.mjs';
import { aplusAdopt } from './apbor.mjs';
import { stokGet } from './stok.mjs';
import { ev, track } from './ph.mjs';
// 19.12: saytdan qabul qilinadigan analitika hodisalari (web.ev)
const WEB_EV = new Set([
  'paywall.viewed',
  'paywall.plan',
  'checkout.click',
  'pricing.viewed',
  'trial.click',
  'lock.click',
  // 20.12: A+ BAHOR 2027 voronkasi (/bahor): ilmoq → test → natija → taklif → to'lov
  'bahor.viewed',
  'bahor.test_start',
  'bahor.test_done',
  'bahor.offer',
  'bahor.checkout',
]);
import { APLUS_ACTIONS, APLUS_FORWARD_KEYS, APLUS_RO_OK } from '@doyse/api/actions';

const MIN = 60e3,
  DAY = 864e5;
const TYPES = ['quiz', 'tasnif', 'xotira'];
const rnd = n =>
  [...crypto.getRandomValues(new Uint8Array(n))].map(x => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join('');
const shuf = a => {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const short = (s, n) => String(s || '').length <= n;

// 17.12: yangi savol bazasi (src/baza.mjs) bor mavzuda test va to'g'ri/noto'g'ri savollar o'shandan (eski uzun javobli savollar o'rniga),
// kartochkalar eski juftlarga qo'shiladi, tasnif to'plamlari eskicha qoladi. Bazada yo'q mavzu — eskicha.
const bazaUstiga = (fan, L) =>
  L.map(T => {
    const B = BAZA[fan]?.[T.t];
    if (!B) return T;
    return { ...T, mc: B.mc.length >= 4 ? B.mc : T.mc, tn: B.tn.length ? B.tn : T.tn, k: [...B.k, ...(T.k || [])] };
  });
// fan -> [{t, name, mc, tn, k}] (mavzular va ular bo'yicha material)
// 17.12 (Sultan karta 4, 23): Ma'muriy va Konstitutsiyaviy huquq mavzulari fan dasturi (M1–M15) tartibida — faqat yangi bazadan
// (eski a01–a10 / k01–k13 savollari yangi mavzularga ko'chirilgan, quiz/baza/manba).
const DASTUR = new Set(['mah', 'kh']);
export function topics(fan) {
  const B = BAZA[fan];
  if (DASTUR.has(fan) && B && Object.keys(B).length)
    return Object.entries(B).map(([t, T]) => ({ t, name: T.name, mc: T.mc, tn: T.tn, k: T.k }));
  return bazaUstiga(fan, eskiTopics(fan));
}
// Studio ro'yxatidagi savollar soni: bazadagi jonli savollar (barcha turlar) yoki eski bank testlari
export const jamiSavol = (fan, T) => BAZA[fan]?.[T.t]?.qs?.length || T.mc.length;
function eskiTopics(fan) {
  if (fan === 'jh')
    return Object.keys(OYIN).map(t => ({
      t,
      name: TOPICS[t]?.uz || t,
      mc: OYIN[t].boron || [],
      tas: OYIN[t].tasnif || [],
      k: (OYIN[t].mos || []).map(x => ({ f: x.a, b: x.b })),
    }));
  const A = arenaOfFan(fan);
  if (!A) return [];
  return A.TOPICS.map(t => ({
    t,
    name: A.T[t],
    mc: A.Q.filter(q => q.t === t && q.k === 'mc'),
    tn: A.Q.filter(q => q.t === t && q.k === 'tn'),
    k: A.K.filter(c => c.t === t),
  }));
}
const xoPairs = T => T.k.filter(c => short(c.f, 60) && short(c.b, 96));
const has = (T, type) =>
  type === 'quiz'
    ? T.mc.length >= 4
    : // 14.11: 4 — yangi 21 fanning minimal banki (mavzuda 4 test); eski fanlarda 4–5 testli mavzu yo'q, ularga ta'siri yo'q
      type === 'tasnif'
      ? T.tas?.length || (T.tn?.length || 0) >= 6
      : xoPairs(T).length >= 4;

let LIST = null;
onBaza(() => {
  LIST = null; // baza R2 dan kech kelsa — katalog qayta tuziladi
});
export function oyinList() {
  if (LIST) return LIST;
  LIST = [];
  for (const fan of Object.keys(FAN_DEF))
    for (const T of topics(fan))
      for (const type of TYPES)
        if (has(T, type))
          LIST.push({
            id: fan + '-' + T.t + '-' + type,
            fan,
            t: T.t,
            type,
            title: T.name,
            n: type === 'quiz' ? Math.min(10, T.mc.length) : type === 'xotira' ? Math.min(6, xoPairs(T).length) : 8,
            jami: jamiSavol(fan, T),
          });
  return LIST;
}

// 12.11 (21-qaror): katalogdan tashqari natijalar ham serverga — aralash mashq (mix-<tur>), imtihon simulyatsiyasi, daraja testi. Fan mijozdan keladi, tekshiriladi.
const VIRT = { sim: ['Imtihon simulyatsiyasi', 50], daraja: ['Daraja testi', 5] };
function virtGame(id, fan) {
  if (!FAN_DEF[fan]) return null;
  const mx = /^mix-([a-z]{2,12})$/.exec(id);
  if (mx) return { id, type: mx[1], fan, title: 'Aralash mashq', max: 12 };
  const v = VIRT[id];
  return v ? { id, type: 'quiz', fan, title: v[0], max: v[1] } : null;
}
// 21-qaror: mavzu progressi orqaga qaytmasin — har mashqning eng yaxshi natijasi (wb_<tg>), 30 talik tarixdan mustaqil
async function bestSet(S, tg, id, n, ok) {
  const B = (await S.get('wb_' + tg)) || {},
    p = B[id];
  if (p && p[1] / p[0] >= ok / n) return;
  B[id] = [n, ok];
  await S.set('wb_' + tg, B);
}

export function oyinGet(id, n = 10) {
  // n — viktorinadagi savollar soni (jonli o'yin mavzu bankidan ko'proq oladi)
  const [fan, t0, type] = String(id || '').split('-');
  if (!FAN_DEF[fan] || !TYPES.includes(type)) return null;
  const t = DASTUR.has(fan) ? yangiKod(fan, t0) : t0;
  const T = topics(fan).find(x => x.t === t);
  if (!T || !has(T, type)) return null;
  const base = { ok: 1, id, fan, t, type, title: T.name };
  if (type === 'quiz')
    return {
      ...base,
      items: shuf(T.mc)
        .slice(0, n)
        .map(q => {
          const c = fan === 'jh' ? 0 : q.c; // jh bo'roni: to'g'ri javob bankda birinchi
          const ix = shuf(q.o.map((_, i) => i)); // 14.11: bankda to'g'ri javob ~55% «A» — har fanda aralashtiramiz
          return { q: q.q, o: ix.map(i => q.o[i]), c: ix.indexOf(c), e: q.e, s: fan === 'jh' ? '' : q.s || '' };
        }),
    };
  if (type === 'tasnif') {
    if (T.tas?.length) {
      const s = T.tas[Math.floor(Math.random() * T.tas.length)];
      return {
        ...base,
        title: s.title,
        cats: s.cats,
        items: shuf(s.cards)
          .slice(0, 8)
          .map(c => ({ t: c.t, c: c.c, e: c.e || '' })),
      };
    }
    return {
      ...base,
      title: 'To‘g‘rimi yoki noto‘g‘rimi?',
      cats: ['To‘g‘ri', 'Noto‘g‘ri'],
      items: shuf(T.tn)
        .slice(0, 8)
        .map(q => ({ t: q.q, c: q.c, e: q.e || '' })),
    };
  }
  return {
    ...base,
    pairs: shuf(xoPairs(T))
      .slice(0, 6)
      .map(c => [c.f, c.b]),
  };
}

/* ---------- kirish ---------- */
// Haqiqiy ism-familiyaga o'xshaydimi: kamida 2 so'z, har biri faqat harflardan (lotin/kirill, o‘ g‘ apostroflari, chiziqcha), 2+ harf
export const ismMi = n => {
  const w = String(n || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return (
    w.length >= 2 &&
    w.length <= 4 &&
    w.every(x => /^[\p{L}][\p{L}'ʻʼ‘’`-]*[\p{L}'ʻʼ‘’]?$/u.test(x) && [...x.replace(/[^\p{L}]/gu, '')].length >= 2)
  );
};
// 16.11 audit: sessiya bazada tokenning xeshi bilan (ws_<sha256>) — baza nusxasi sizsa ham sessiyani o'g'irlab bo'lmaydi.
// Eski ochiq kalitlar (ws_<token>, 30 kunda o'zi tugaydi) hamon o'qiladi.
const wsKey = async tok => 'ws_' + (await sha('ws:' + tok));
// 17.12 (Sultan, kirish 4-karta): kirgan odam «Chiqish» bosilmaguncha eslab qolinadi — amalda muddatsiz (10 yil, faol bo'lsa uzayadi)
const SESS = 3650 * DAY;
export async function session(S, tg, name) {
  const tok = rnd(32);
  await S.set(await wsKey(tok), { tg, name: String(name || '').slice(0, 60), exp: now() + SESS });
  return { ok: 1, token: tok, name: String(name || '').slice(0, 60) };
}
export async function who(S, tok) {
  if (!/^[a-z0-9]{32}$/.test(String(tok || ''))) return null;
  const k = await wsKey(tok);
  let s = await S.get(k),
    old = 0;
  if (!s) {
    s = await S.get('ws_' + tok);
    old = !!s;
  }
  if (!s || s.exp <= now()) return null;
  // 17.12 (Sultan, kirish 1–2-karta): faqat Telegram. Google veb-hisobi (tg < 0, Telegramsiz) endi kirgan hisoblanmaydi —
  // bir marta Telegram orqali kiradi. Telegram hisobiga ulangan Google (tg > 0) — oddiy Telegram sessiyasi.
  if (!(Number(s.tg) > 0)) return null;
  // faol sessiya muddati sutkada bir marta SESS ga uzayadi; eski ochiq kalit xeshli kalitga ko'chadi
  if (old || s.exp - now() < SESS - DAY || s.exp - now() > SESS) {
    const n = { ...s, exp: now() + SESS };
    S.later(S.set(k, n));
    if (old) S.later(S.del('ws_' + tok));
    return n;
  }
  return s;
}
// sayt (token) yoki Mini App (stok) — ikkalasi bitta Telegram akkauntiga (tg) olib boradi: kunlik limit va natija umumiy
export async function webWho(S, b) {
  if (b.token) return who(S, b.token);
  const s = b.stok ? await stokGet(S, b.stok) : null;
  return s?.tg ? s : null;
}
// Bot: /start wl_<kod> -> tasdiq tugmasi; callback wl:<kod> -> so'rov tasdiqlanadi (tg.mjs chaqiradi)
// Xavfsizlik (09.11): begona odam o'z kodini yuborib, qurbon tasdiqlasa sessiya unga o'tardi — endi brauzerdagi raqam botda tanlanadi;
// noto'g'ri raqam so'rovni bekor qiladi. num — 2 xonali raqam, n — foydalanuvchi tanlagani.
// 17.11 xavfsizlik: 3 → 6 raqam (ko'r-ko'rona bosish 1/3 o'rniga 1/6), botda qaysi domen va qachon boshlangani ham ko'rinadi
// 20.11 (egasi polli): sinov serverida bot kaliti yo'q — kirish so'rovlari (faqat wl_<kod>) prod bazasidagi LOGIN_DB ga yoziladi; prod bot ularni o'z bazasida topib tasdiqlaydi.
// Prodda LOGIN_DB yo'q — oddiy S. Boshqa kalit (wl_ dan boshqa) bu orqali o'tmaydi.
const lk = S => {
  const D = S.env?.LOGIN_DB;
  if (!D) return S;
  const ok = k => /^wl_[a-z0-9]{1,12}$/.test(k);
  return {
    async get(k) {
      if (!ok(k)) return null;
      const r = await D.prepare('SELECT v FROM kv WHERE k = ?').bind(k).first();
      try {
        return r ? JSON.parse(r.v) : null;
      } catch {
        return null;
      }
    },
    async set(k, v) {
      if (ok(k))
        await D.prepare('INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v')
          .bind(k, JSON.stringify(v))
          .run();
    },
    async del(k) {
      if (ok(k)) await D.prepare('DELETE FROM kv WHERE k = ?').bind(k).run();
    },
  };
};
// 20.11 (egasi polli, donme.uz uslubi): botda raqam TANLANMAYDI — qurilma, IP va kod ko'rsatiladi, bitta [Tasdiqlash]/[Bekor] tugmasi. Kod saytdagi bilan solishtiriladi (fishingga qarshi).
const devOf = ua => {
  ua = String(ua || '');
  const br = /Edg\//.test(ua)
      ? 'Edge'
      : /OPR\/|Opera/.test(ua)
        ? 'Opera'
        : /Firefox\//.test(ua)
          ? 'Firefox'
          : /Chrome\/|CriOS/.test(ua)
            ? 'Chrome'
            : /Safari\//.test(ua)
              ? 'Safari'
              : 'Brauzer',
    os = /Windows/.test(ua)
      ? 'Windows'
      : /iPhone|iPad|iOS/.test(ua)
        ? 'iOS'
        : /Android/.test(ua)
          ? 'Android'
          : /Mac OS X|Macintosh/.test(ua)
            ? 'macOS'
            : /Linux/.test(ua)
              ? 'Linux'
              : '';
  return br + (os ? ' · ' + os : '');
};
export async function webLoginInfo(S, code) {
  const r = await S.get(
    'wl_' +
      String(code || '')
        .replace(/[^a-z0-9]/g, '')
        .slice(0, 12),
  );
  if (!r || r.st !== 'wait' || now() - r.t > 5 * MIN) return null;
  return { o: r.o || '', t: r.t, ip: r.ip || '', dev: r.dev || '', num: r.num || 0 };
}
export async function webLoginConfirm(S, code, tg, name, n) {
  // n: 'ok' | 'no' (eski xabarlardagi raqam ham — r.num bo'lsa tekshiriladi)
  code = String(code || '')
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 12);
  const r = await S.get('wl_' + code);
  if (!r || r.st !== 'wait' || now() - r.t > 5 * MIN) return false;
  if (n === 'no') {
    await S.set('wl_' + code, { ...r, st: 'no' });
    return 'no';
  }
  if (r.num && n !== 'ok' && Number(n) !== r.num) {
    await S.set('wl_' + code, { ...r, st: 'bad' });
    return 'num';
  }
  await S.set('wl_' + code, { ...r, st: 'ok', tg, name: String(name || '').slice(0, 60) });
  return true;
}
// 09.12 (DOY-0043): tasdiqdan keyin bot «Brauzerda davom etish» havolasini beradi — Telegram uni boshqa brauzerda ochadi, u yerda sir k yo'q.
// Havola faqat tasdiqlagan odamning shaxsiy chatiga boradi: 5 daqiqa, bir marta. Admin domeniga berilmaydi.
const ONCE_O = ['https://doyse.uz', 'https://www.doyse.uz', 'https://mini.doyse.uz'];
const onceKey = async t => 'wo_' + (await sha('wo:' + t));
export async function webLoginOnce(S, code, tg, name) {
  const r = await S.get('wl_' + code);
  if (!r || r.st !== 'ok' || r.tg !== tg || !ONCE_O.includes(r.o)) return '';
  const t = rnd(32);
  await S.set(await onceKey(t), { tg, name: String(name || '').slice(0, 60), exp: now() + 5 * MIN });
  return r.o + '/#wo=' + t;
}
// Telegram Login Widget imzosi: HMAC-SHA256(data_check_string, SHA256(BOT_TOKEN))
async function tgWidgetOk(env, d) {
  if (!env.BOT_TOKEN || !d || typeof d !== 'object' || !d.hash || !d.id) return false;
  if (now() / 1000 - Number(d.auth_date) > 86400) return false;
  const str = Object.keys(d)
    .filter(k => k !== 'hash' && d[k] != null)
    .sort()
    .map(k => k + '=' + d[k])
    .join('\n');
  const key = await crypto.subtle.importKey(
    'raw',
    await crypto.subtle.digest('SHA-256', new TextEncoder().encode(env.BOT_TOKEN)),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = [...new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(str)))]
    .map(x => x.toString(16).padStart(2, '0'))
    .join('');
  return safeEq(sig, String(d.hash));
}

// monorepo: ro'yxatlar bitta joyda — packages/api/src/aplus-actions.ts (A+ ham shuni ishlatadi)
export const PUBLIC_SAYT = {
  // 15.11: `o` — kirish boshlangan domen; botdagi «Saytga qaytish» o'sha yerga (admin.doyse.uz dan kirganda doyse.uz ga otib yuborardi)
  async 'web.login.start'(S, b) {
    if (b?._ip && !(await rl(S, 'wl:' + b._ip, 600, 600))) return { err: 'slow' };
    const code = rnd(10),
      k = rnd(24),
      num = 100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000);
    await lk(S).set('wl_' + code, {
      st: 'wait',
      t: now(),
      k,
      num,
      o: b?._origin || '',
      ip: String(b?._ip || '').slice(0, 45),
      dev: devOf(b?._ua),
    });
    return { ok: 1, code, k, num, bot: S.env?.BOT_USERNAME || 'doyse_uz_bot' };
  },
  async 'web.login.poll'(S, b) {
    const L = lk(S),
      code = String(b.code || '')
        .replace(/[^a-z0-9]/g, '')
        .slice(0, 12),
      r = code && (await L.get('wl_' + code));
    if (!r || now() - r.t > 10 * MIN) return { err: 'expired' };
    // 17.11 xavfsizlik (login CSRF): kodni bilgan begona brauzer (?wl= havolasi) sessiya ololmaydi — faqat start'ni boshlagan brauzerdagi sir k bilan
    if (r.k && String(b.k || '') !== r.k) return { err: 'key' };
    if (r.st === 'no') {
      await L.del('wl_' + code);
      return { err: 'cancel' };
    }
    if (r.st !== 'ok') return { ok: 1, wait: 1 };
    await L.del('wl_' + code);
    return session(S, r.tg, r.name);
  },
  async 'web.login.once'(S, b) {
    if (b?._ip && !(await rl(S, 'wo:' + b._ip, 600, 600))) return { err: 'slow' };
    if (!/^[a-z0-9]{32}$/.test(String(b.t || ''))) return { err: 'expired' };
    // o'qish va o'chirish bitta so'rovda — ikki marta ishlatib bo'lmaydi
    const r = await S.db
        .prepare('DELETE FROM kv WHERE k = ? RETURNING v')
        .bind(await onceKey(b.t))
        .first(),
      x = r && JSON.parse(r.v);
    return x && x.exp > now() ? session(S, x.tg, x.name) : { err: 'expired' };
  },
  // 18.12 (Sultan karta: kompyuterdagi Telegramda «Brauzerda ochish»): kirgan sessiyadan 2 daqiqalik bir martalik havola —
  // doyse.uz brauzerda shu hisob bilan ochiladi (web.login.once bilan bir xil kalit, faqat kirgan odamning o'zi oladi).
  async 'web.login.brauzer'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    if (!(await rl(S, 'wb:' + s.tg, 20, 3600))) return { err: 'slow' };
    const t = rnd(32);
    await S.set(await onceKey(t), { tg: s.tg, name: s.name || '', exp: now() + 2 * MIN });
    const yol = /^\/[a-z0-9/_-]*$/i.test(String(b.yol || '')) ? String(b.yol) : '/';
    return { ok: 1, url: 'https://doyse.uz' + yol + '#wo=' + t };
  },
  async 'web.login.tg'(S, b) {
    if (!(await tgWidgetOk(S.env, b.data))) return { err: 'sign' };
    return session(S, Number(b.data.id), [b.data.first_name, b.data.last_name].filter(Boolean).join(' '));
  },
  // Bitta tizim, ikki eshik (QURISH-REJA 1-bosqich): sayt sessiyasi → Mini App talaba tokeni (stok). Keyin sayt Mini App amallarini (v33.home, me.stats, top…) shu stok bilan chaqiradi.
  async 'web.fans'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    let u = await getUser(S, s.tg);
    const pro = {
      prem: (await ugPremium(S, s.tg)) ? 1 : 0,
      yo: (await premiumTgP(S, s.tg)).yo, // 18.12: Premium yo'nalishi — 's' | 'f'; '' — ikkalasi
      vip: (await extPrem(S, s.tg, true)) ? 1 : 0,
      ob: (await obGet(S, s.tg)) || null,
      fio: (await fioUsed(S, s.tg)) ? 1 : 0,
      pref: (await S.get('pref_' + s.tg)) || null, // 17.12 (Sultan): sayt va mini app sozlamalari bir xil (maskot, yozuv, ovoz, maqsad, rekordlar)
    };
    // Q7 (12.12): ism bitta so'zdan iborat (Telegramda familiya yo'q) va hali tasdiqlanmagan — sayt bir marta so'raydi
    // 17.12 (Sultan, kirish 6-karta B, 7-karta): faqat familiyasi yo'q yoki nik bo'lganlardan (bitta so'z, raqam, emoji, belgi) bir marta so'raladi
    const ism1 = async n => (ismMi(n) || (await fioDone(S, s.tg)) ? 0 : 1); // 10.11 (28-poll): saytda Premium holati va onboarding; 12.11: fio — «Ism-familiyani o'zgartirish» ishlatilgan
    // 14.11 (8-poll): fan tanlash YO'Q — kirgan har kim (talaba, ustoz, Creator, admin, Google veb-hisobi) fanga o'zi yoziladi; birinchi ochiq fandan boshlanadi
    const fan0 = async () => (await fanList(S)).find(f => f.st === 'open')?.id || '';
    if (!u || (u.r === 's' && u.st !== 'ok')) {
      if (!pro.ob && (pro.ob = await aplusAdopt(S, s.tg))) pro.prem = (await ugPremium(S, s.tg)) ? 1 : 0; // 14.11: A+ foydalanuvchisi — so'roqsiz Abituriyent
      const name = await nameOfTg(S, s.tg, s.name),
        j = await webJoin(S, s.tg, name, await fan0());
      if (j.err) return { ok: 1, noreg: 1, ...pro, name, ism1: await ism1(name) }; // ochiq fan yo'q (yoki yozilmadi) — eski holat
      u = await getUser(S, s.tg);
    }
    let E = learner(u) ? await enrollments(S, u.tg) : [];
    if (learner(u) && !E.length && !(await webJoin(S, u.tg, u.name, await fan0())).err) E = await enrollments(S, u.tg);
    const my = E.map(e => ({ fan: e.fan, gr: e.gr, sgr: e.sgr || '' }));
    if (u.r !== 's') {
      const name = await nameOfTg(S, s.tg, (u.name !== 'Shtab' && u.name) || s.name);
      return { ok: 1, staff: 1, ...pro, r: u.r, name, ism1: await ism1(name), my };
    } // 10.11: ustoz ham o'quvchi   // 09.11: st tekshirilmaydi — ustoz/admin qayta ro'yxatga yuborilmaydi
    const last = (await S.get('enl_' + u.tg)) || '';
    // 09.11: Mini App'dagi har qanday fan (saytda hali «tez kunda» bo'lsa ham) — profil va seriya bitta
    const name = await nameOfTg(S, s.tg, u.name || s.name);
    return { ok: 1, ...pro, name, ism1: await ism1(name), last, my };
  },
  // 17.12 (Sultan): sayt (doyse.uz) va mini app (mini.doyse.uz) — ikki alohida manzil, brauzer sozlamalarni alohida eslaydi.
  // Kichik sozlamalar hisobga saqlanadi: faqat dy_ bilan boshlanuvchi kalitlar, qiymat ≤ 800 belgi, jami ≤ 8 KB.
  async 'web.pref'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const v = b.v && typeof b.v === 'object' && !Array.isArray(b.v) ? b.v : null;
    if (!v) return { err: 'v' };
    const out = {};
    for (const [k, x] of Object.entries(v).slice(0, 80)) {
      if (!/^dy_[a-z0-9_-]{1,40}$/i.test(k)) continue;
      if (x === null) out[k] = null;
      else if (typeof x === 'string' && x.length <= 800) out[k] = x;
    }
    const eski = (await S.get('pref_' + s.tg))?.v || {};
    const yangi = { ...eski, ...out };
    for (const k of Object.keys(yangi)) if (yangi[k] === null) delete yangi[k];
    if (JSON.stringify(yangi).length > 8192) return { err: 'size' };
    const ts = now();
    await S.set('pref_' + s.tg, { v: yangi, ts });
    return { ok: 1, ts };
  },
  // 19.12 (Sultan «tuzat hammasini», sotuv tahlili): yangi saytda analitika yo'q edi — to'lov voronkasi ko'rinmasdi.
  // Faqat ro'yxatdagi hodisalar; kirganlar — tg_hash, mehmonlar — tasodifiy aid (shaxsiy ma'lumot yuborilmaydi).
  // 20.12 (A+ BAHOR 2027, 9-poll): /bahor ilmoq testi — kirishsiz, 5 ta sertifikat savoli (har biri boshqa qonundan).
  // Javoblar mijozda tekshiriladi (boshqa mashqlardagidek); natija qonun nomlari bilan «zaif mavzular» uchun.
  // 20.12 (Sultan): savollar haqiqiy imtihon darajasida — rasmiy T-760 namunasi va shu formatdagi mock variantlardan (A+ questions, sert-mock:*)
  async 'web.bahor.test'(S) {
    const R = await S.db
      .prepare(
        `SELECT q.id, q.stem, q.context, q.payload, q.answer, q.legacy_key FROM questions q
         WHERE q.pool = 'variant' AND q.type = 'single' AND q.status = 'published' AND q.legacy_key LIKE 'sert-mock:%'
           AND q.stem NOT LIKE '%jadval%' AND q.stem NOT LIKE '%diagramma%' AND q.stem NOT LIKE '%ajratib%'
           AND q.stem NOT LIKE '%rasm%' AND q.stem NOT LIKE '%sxema%' AND q.stem NOT LIKE '%Atamalar%'
         ORDER BY (q.legacy_key LIKE 'sert-mock:21-%') DESC, random() LIMIT 80`,
      )
      .all();
    const qs = bahorSavollar(R.results || []);
    if (qs.length < 5) return { err: 'kam' };
    return { ok: 1, qs, nom: Object.fromEntries(qs.map(q => [q.t, q.t])) };
  },
  async 'web.ev'(S, b) {
    const e = String(b?.e || '');
    if (!WEB_EV.has(e)) return { err: 'e' };
    const pr = {};
    for (const [k, x] of Object.entries(b?.p && typeof b.p === 'object' ? b.p : {}).slice(0, 8))
      if (/^[a-z_]{1,20}$/.test(k) && (typeof x === 'number' || (typeof x === 'string' && x.length <= 60))) pr[k] = x;
    pr.surface = 'sayt';
    const s = b?.token ? await who(S, b.token) : null;
    if (s?.tg) {
      if (!(await rl(S, 'we:' + s.tg, 120, 3600))) return { ok: 1 };
      ev(S, { tg: s.tg }, e, pr);
      return { ok: 1 };
    }
    const aid = String(b?.aid || '');
    if (!/^[a-z0-9]{8,24}$/.test(aid)) return { ok: 1 };
    if (b?._ip && !(await rl(S, 'we:' + b._ip, 300, 3600))) return { ok: 1 };
    if (!S.dev) track(S.env, S.ctx, 'g_' + aid, e, { ...pr, mehmon: 1 });
    return { ok: 1 };
  },
  // Q7 (12.12): «Ism Familiya»ni bir marta so'rash — tasdiqlangan ism hamma joyga (fan profillari, tg_user, to'lovlar)
  async 'web.fio'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    if (await fioDone(S, s.tg)) return { err: 'once' };
    const name = fioClean(b.name);
    if (!name) return { err: 'name' };
    return (await fioSet(S, s.tg, name)) ? { ok: 1, name } : { err: 'once' };
  },
  async 'web.join'(S, b) {
    // 09.11 (251): ro'yxatsiz — Telegram sessiyasi + fan tanlovi yetadi
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    return webJoin(S, s.tg, s.name, String(b.fan || ''));
  },
  async 'web.use'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const u = await getUser(S, s.tg);
    if (!learner(u)) return { err: 'noreg' };
    const e = (await enrollments(S, u.tg)).find(x => x.fan === String(b.fan || ''));
    return e ? useEnroll(S, u, e) : webJoin(S, s.tg, u.name, String(b.fan || '')); // 14.11: yozilmagan fan — ochilganda o'zi yoziladi
  },
  // 2-bosqich (QURISH-REJA, 75/100-qarorlar): A+ Sertifikat saytda. Brauzer A+ ga to'g'ridan-to'g'ri ulanmaydi: Doyse sessiyasidagi
  // telegram_id bilan A+ serverining /api/doyse route'iga (APLUS_SSO_SECRET) proksi. Baholash/limit/Premium — A+ ning o'z kodi.
  async 'web.aplus'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const env = S.env || {};
    if (!env.APLUS_URL || !env.APLUS_SSO_SECRET) return { err: 'off' };
    const a = String(b.x || '');
    if (!APLUS_ACTIONS.includes(a)) return { err: 'action' };
    if (env.APLUS_RO === '1' && !APLUS_RO_OK.includes(a)) return { err: 'ro' }; // sinov: A+ prod bazasiga yozuv yo'q
    const body = { tg: s.tg, name: s.name, a, doyse_premium: !!(await premiumOwn(S, s.tg)) }; // bitta Premium: Doyse obunasi A+ ni ham ochadi
    for (const k of APLUS_FORWARD_KEYS) if (b[k] !== undefined) body[k] = b[k];
    // 18.12 (Sultan): darslik/mavzu testida bir ishlashdagi savollar soni tarifga bog'liq (O'yinlardagidek):
    // VIP — mavzudagi hammasi, Premium — 20, bepul — 5. Son shu yerda (serverda) belgilanadi, mijozdan kelgani faqat kamaytiradi.
    if (a === 'mashq.start') {
      const lim = (await extPrem(S, s.tg, true)) ? 400 : (await ugPremium(S, s.tg)) ? 20 : 5;
      const so = Math.floor(Number(b.n));
      body.n = so >= 1 ? Math.min(so, lim) : lim;
    }
    try {
      const r = await fetch(env.APLUS_URL.replace(/\/$/, '') + '/api/doyse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-doyse-secret': env.APLUS_SSO_SECRET },
        body: JSON.stringify(body),
      });
      const j = await r.json().catch(() => null);
      if (a === 'home' && j?.ok) {
        // A+ ning O'Z obunasi (own_premium) — Doyse Premium'ni ochadi; maydon yo'q (eski A+) — ochmaydi (Doyse dan kelgan huquq qaytib keshlanmasin)
        const own = j.own_premium === true,
          until = Date.parse(j.premium_until || '') || now() + 864e5;
        if (own) await S.set('apr_' + s.tg, { until });
        else await S.del('apr_' + s.tg);
      }
      return j || { err: 'aplus', code: r.status };
    } catch (e) {
      return { err: 'aplus' };
    }
  },
  async 'web.me'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    return { ok: 1, name: s.name, res: (await S.get('wr_' + s.tg)) || [], best: (await S.get('wb_' + s.tg)) || {} };
  },
  // 20.12: localStorage o'chib ketgan brauzer — HttpOnly cookie'dagi tokendan sessiyani tiklaydi; token bilan chaqirilsa —
  // shu (tirik) token cookie'ga yoziladi (avval kirganlar uchun). Cookie'ni index.mjs qo'yadi/o'chiradi (cookieQoy).
  async 'web.login.cookie'(S, b) {
    const tok = String(b.token || b._ck || '');
    const s = await who(S, tok);
    return s ? { ok: 1, token: tok, name: s.name || '' } : { err: 'auth' };
  },
  async 'web.logout'(S, b) {
    if (await who(S, b.token)) {
      await S.del(await wsKey(b.token));
      await S.del('ws_' + b.token);
    }
    return { ok: 1 };
  },
  // natija: profil tarixiga va (fanga yozilgan bo'lsa) shu fandagi kunlik faollikka — seriya shu orqali o'sadi
  async 'web.result'(S, b) {
    const s = await webWho(S, b);
    if (!s) return { err: 'auth' };
    const g = oyinList().find(x => x.id === b.id) || virtGame(String(b.id || ''), String(b.fan || ''));
    if (!g) return { err: 'id' };
    if (!(await rl(S, 'wres:' + s.tg, 200, 3600))) return { err: 'slow' }; // xavfsizlik: lenta/TOP ni to'ldirib yuborish cheklovi
    const n = Math.max(1, Math.min(Number(b.n) || 0, g.max || 12)),
      ok = Math.max(0, Math.min(Number(b.ok) || 0, n));
    const x = { id: g.id, title: g.title, type: g.type, fan: g.fan, n, ok, t: now() };
    await kvUpdate(S, 'wr_' + s.tg, [], L => [x, ...(Array.isArray(L) ? L : [])].slice(0, 30)); // 16.11 audit: parallel natijalar yo'qolmaydi
    const m = await memByTg(S, s.tg, g.fan);
    if (m) await addAct(S, m.pk, n, ok);
    if (g.max) return { ok: 1, act: m ? 1 : 0 }; // katalogdan tashqari: lenta va mavzu progressiga kirmaydi
    await bestSet(S, s.tg, g.id, n, ok);
    await onPlay(S, g, s.tg, ok, n, b.wq); // 3-bosqich: o'ynalish soni + jonli lenta
    return { ok: 1, act: m ? 1 : 0 };
  },
};

/** T-760 formatidagi savollardan 5 tasini tanlaydi: har xil qonun, 2 tasi rasmiy namunadan, javob variantlari aralashtiriladi */
export function bahorSavollar(rows, n = 5, r = Math.random) {
  const kod = v => /^(?=.*\d)[\sa-hIV0-9,;.\-–]+$/.test(String(v)); // «a-1, 6; b-2, 5», «2, 4»
  const qonun = (stem, ctx) => {
    const m = String(stem + ' ' + (ctx || '')).match(/\(([^()]*?(?:kodeks|qonun|Konstitutsiya)[^(),]*)/i);
    if (!m) return 'Huquq nazariyasi';
    const t = m[1]
      .replace(/O‘zbekiston Respublikasi(ning|da)?\s*/g, '')
      .replace(/["“”«»]/g, '')
      .replace(/\s+\d.*$/, '')
      .replace(/^(da|ning)\s+/i, '')
      .replace(/\bKonstitutsiyasi\b/i, 'Konstitutsiya')
      .replace(/\bkodeksi(ning)?\b/i, 'kodeksi')
      .replace(/\bqonuni\b/, 'qonun')
      .replace(/^Mamuriy/, 'Ma’muriy')
      .trim()
      .toLowerCase();
    return t ? t[0].toUpperCase() + t.slice(1) : 'Huquq nazariyasi';
  };
  const out = [],
    bor = new Set();
  let rasmiy = 0;
  for (const x of rows) {
    if (out.length >= n) break;
    let p, a;
    try {
      p = JSON.parse(x.payload || '{}');
      a = JSON.parse(x.answer || '{}');
    } catch {
      continue;
    }
    const o = Array.isArray(p.options) ? p.options.map(String) : [];
    const b = Array.isArray(p.statements) ? p.statements.map(String) : [];
    const c = Number(a.index);
    if (o.length !== 4 || !(c >= 0 && c < 4)) continue;
    if (o.some(kod) && b.length < 2) continue; // «1, 3» kabi javoblar bandlarsiz ma'nosiz
    const t = qonun(x.stem, x.context);
    const t760 = String(x.legacy_key).startsWith('sert-mock:21-');
    if (bor.has(t) || (t760 && rasmiy >= 2)) continue;
    bor.add(t);
    if (t760) rasmiy++;
    const tar = [0, 1, 2, 3].sort(() => r() - 0.5);
    out.push({
      id: 'q' + x.id,
      t,
      q: String(x.stem),
      k: x.context ? String(x.context) : '',
      b,
      o: tar.map(i => o[i]),
      c: tar.indexOf(c),
      r: t760 ? 1 : 0,
    });
  }
  return out;
}
