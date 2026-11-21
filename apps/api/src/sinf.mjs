// doyse.uz — ochiq platforma: ustoz sinflari (14-poll, docs/USTOZ-SINF-REJA.md). Eski universitet guruhlari (tch, groups) bilan aralashmaydi.
// Yangi D1 jadvali yo'q — hammasi kv da (prodda migratsiya kerak emas):
//   ust_<tg>   ustoz profili { tg, ism, ish, ijt[], ochiq, holat: 'ok'|'blok', vip_until, kod, ts }   ustk_<kod> → tg (ochiq sahifa #/ustozlar/<kod>)
//   cls_<id>   sinf { id, tg (ustoz), nom, fan, ochiq, kod, on, ts }       clsk_<kod> → id
//   clsu_<tg>  ustozning sinf id lari []                                     clsm_<id> → a'zolar [{ tg, ts }]
//   clsj_<tg>  talabaning sinf id lari []                                    ref_<tg>  → ustoz tg (20% ulush uchun, birinchi sinf)
import { who } from './sayt.mjs';
import { getUser } from './tg.mjs';
import { now, rnd } from './util.mjs';
import { apSync } from './apsync.mjs'; // 16.11: admin VIP → A+
import { rl } from './sayt4.mjs';
import { gameMeta, kvRange, parse, ugPremium } from './sayt3.mjs';
import { tchNotify, notifyTeachers } from './tg.mjs';
import { planOf } from './premium.mjs';
import { pulOf, pulList, pulPay, VIP } from './ustpul.mjs';
import { fioNeed, nameOfTg } from './fio.mjs';

export const LIM = { cls: 2, stud: 60, ai: 20 }; // bepul/Premium ustoz; VIP — cheksiz
const str = (v, n) =>
  Array.from(String(v ?? ''), c => (c < ' ' ? ' ' : c))
    .join('')
    .trim()
    .slice(0, n);
const URL_RE =
  /^https:\/\/(t\.me|telegram\.me|(www\.)?instagram\.com|(www\.)?youtube\.com|youtu\.be|(www\.)?tiktok\.com|(www\.)?facebook\.com)\/[\w.@/-]{1,80}$/i;
export const ijtClean = L =>
  (Array.isArray(L) ? L : [])
    .slice(0, 4)
    .map(x => str(x, 120))
    .filter(u => URL_RE.test(u));
const ID_RE = /^[a-z0-9]{8}$/,
  KOD_RE = /^[a-z0-9]{6}$/,
  FAN_RE = /^[a-z0-9]{1,12}$/,
  ABC = 'abcdefghijkmnpqrstuvwxyz23456789';
const vip = u => Number(u?.vip_until) > now();
const ustOk = u => u && u.holat === 'ok';

export async function ustAdd(S, tg, r) {
  // admin tasdig'i yoki Premium — ochiq platforma ustozi
  const old = await S.get('ust_' + tg);
  const u = {
    tg,
    ism: str(r.name, 60),
    ish: str(r.ish, 120),
    ijt: ijtClean(r.ijt),
    ochiq: old?.ochiq ?? r.ochiq ?? 1,
    holat: 'ok',
    vip_until: old?.vip_until || 0,
    kod: old?.kod || rnd(6, ABC),
    ts: old?.ts || now(),
    ...(r.premOnly ? { prem: 1 } : {}),
  }; // prem — admin tasdig'isiz, Premium hisobiga ochilgan (Premium tugasa — 'kut')
  await S.set('ust_' + tg, u);
  await S.set('ustk_' + u.kod, tg);
  await S.del('tq_' + tg);
  return u;
}
// Ro'yxatlar (clsu_/clsm_/clsj_) — atomik: «o'qi-o'zgartir-yoz» bir vaqtda kelgan ikki so'rovdan birini yo'qotardi
async function kvPush(S, k, x) {
  await S.db
    .prepare(
      "INSERT INTO kv (k, v) VALUES (?1, json_array(json(?2))) ON CONFLICT(k) DO UPDATE SET v = json_insert(kv.v, '$[#]', json(?2))",
    )
    .bind(k, JSON.stringify(x))
    .run();
  S.cache?.delete?.(k);
}
async function kvPull(S, k, f, x) {
  // f: '' — qiymatning o'zi (id), '$.tg' — obyekt maydoni
  const q = f ? "json_extract(value, '" + f + "')" : 'value';
  await S.db
    .prepare(
      'UPDATE kv SET v = (SELECT json_group_array(json(json_quote(value))) FROM json_each(kv.v) WHERE ' +
        q +
        ' IS NOT ?2) WHERE k = ?1',
    )
    .bind(k, x)
    .run();
  S.cache?.delete?.(k);
}
async function clsList(S, tg) {
  const ids = (await S.get('clsu_' + tg)) || [];
  return (await Promise.all(ids.map(id => S.get('cls_' + id)))).filter(Boolean);
}
async function studCount(S, L) {
  let n = 0;
  for (const c of L) if (c.on) n += ((await S.get('clsm_' + c.id)) || []).length;
  return n;
}
async function mine(S, b) {
  // sessiya + ustoz + o'z sinfi
  const s = await who(S, b.token);
  if (!s) return { err: 'auth' };
  const u = await S.get('ust_' + s.tg);
  if (!ustOk(u)) return { err: !u ? 'noust' : u.holat === 'kut' ? 'kut' : 'blok' };
  if (b.id == null) return { s, u };
  const id = String(b.id);
  if (!ID_RE.test(id)) return { err: 'id' };
  const c = await S.get('cls_' + id);
  if (!c || c.tg !== s.tg) return { err: 'id' };
  return { s, u, c };
}
const pubCls = (c, n) => ({ id: c.id, nom: c.nom, fan: c.fan, ochiq: c.ochiq, kod: c.kod, on: c.on, n });

export const PUBLIC_SINF = {
  async 'web.ust.me'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const u = await S.get('ust_' + s.tg);
    if (!u) {
      const pl = await planOf(S);
      return { ok: 1, ust: null, vipn: VIP, manual: pl.manual_on ? pl.manual || '' : '' };
    } // VIP hammaga: rekvizit ustoz bo'lmaganga ham
    // 12.11 28-poll: Premium hisobiga ochilgan ustoz — Premium tugasa maqom to'xtaydi ('kut': sinflar saqlanadi, admin tasdig'i so'raladi); Premium qaytsa — o'zi ochiladi
    if (u.prem && u.holat !== 'blok') {
      const p = await ugPremium(S, s.tg);
      if (u.holat === 'ok' && !p) {
        u.holat = 'kut';
        await S.set('ust_' + s.tg, u);
        const q = {
          tg: s.tg,
          name: u.ism,
          un: '',
          groups: [],
          ts: now(),
          src: 'premium-tugadi',
          tel: '',
          ish: u.ish || '',
          ijt: u.ijt || [],
          taklif: 'Premium tugadi — ustoz maqomi tasdiq kutmoqda',
          prem: 0,
        };
        await S.set('tq_' + s.tg, q);
        await tchNotify(S, q);
      } else if (u.holat === 'kut' && p) {
        u.holat = 'ok';
        await S.set('ust_' + s.tg, u);
        await S.del('tq_' + s.tg);
      }
    }
    if (u.ism === 'Shtab' && s.name) {
      u.ism = s.name;
      await S.set('ust_' + s.tg, u);
    } // eski web.ust.on texnik nomni ism qilib yozgan — ochiq ustoz sahifasida ham ko'rinardi
    if (!u.kod) {
      u.kod = rnd(6, ABC);
      await S.set('ust_' + s.tg, u);
      await S.set('ustk_' + u.kod, s.tg);
    } // 4-bosqichdan oldingi yozuvlar
    const L = await clsList(S, s.tg),
      cls = await Promise.all(
        L.map(async c => ({
          ...pubCls(c, ((await S.get('clsm_' + c.id)) || []).length),
          ...(c.on ? await clsStat(S, c) : {}),
        })),
      );
    const plan = await planOf(S),
      pul = await pulOf(S, s.tg);
    return {
      ok: 1,
      ust: u,
      vip: vip(u) ? 1 : 0,
      lim: vip(u) ? null : LIM,
      cls,
      pul,
      vipn: VIP,
      manual: plan.manual_on ? plan.manual || '' : '',
    };
  },
  async 'web.ust.set'(S, b) {
    const r = await mine(S, { token: b.token });
    if (r.err) return r;
    const u = { ...r.u, ism: str(b.ism, 60) || r.u.ism, ish: str(b.ish, 120) || r.u.ish }; // yuborilmagan maydon o'zgarmaydi
    if (b.ijt != null) u.ijt = ijtClean(b.ijt);
    if (b.ochiq != null) u.ochiq = b.ochiq ? 1 : 0;
    await S.set('ust_' + r.s.tg, u);
    await S.del(UCAT);
    return { ok: 1, ust: u };
  },
  async 'web.cls.new'(S, b) {
    const r = await mine(S, { token: b.token });
    if (r.err) return r;
    const nom = str(b.nom, 60),
      fan = String(b.fan || '');
    if (nom.length < 3) return { err: 'nom' };
    if (!FAN_RE.test(fan)) return { err: 'fan' };
    const L = await clsList(S, r.s.tg);
    if (!vip(r.u) && L.filter(c => c.on).length >= LIM.cls) return { err: 'lim', k: 'cls' };
    if (!(await rl(S, 'cn:' + r.s.tg, 10, 3600))) return { err: 'slow' };
    const c = {
      id: rnd(8, 'abcdefghijkmnpqrstuvwxyz23456789'),
      tg: r.s.tg,
      nom,
      fan,
      ochiq: b.ochiq ? 1 : 0,
      kod: rnd(6, 'abcdefghijkmnpqrstuvwxyz23456789'),
      on: 1,
      ts: now(),
    };
    await S.set('cls_' + c.id, c);
    await S.set('clsk_' + c.kod, c.id);
    await kvPush(S, 'clsu_' + r.s.tg, c.id);
    if (!vip(r.u) && (await clsList(S, r.s.tg)).filter(x => x.on).length > LIM.cls) {
      // bir vaqtda ikki so'rov: ortiqchasi qaytariladi
      await kvPull(S, 'clsu_' + r.s.tg, '', c.id);
      await S.del('cls_' + c.id);
      await S.del('clsk_' + c.kod);
      return { err: 'lim', k: 'cls' };
    }
    await S.del(UCAT);
    return { ok: 1, cls: pubCls(c, 0) };
  },
  async 'web.cls.set'(S, b) {
    const r = await mine(S, b);
    if (r.err) return r;
    const c = { ...r.c };
    if (b.nom != null) {
      const n = str(b.nom, 60);
      if (n.length < 3) return { err: 'nom' };
      c.nom = n;
    }
    if (b.ochiq != null) c.ochiq = b.ochiq ? 1 : 0;
    if (b.on != null) {
      if (b.on && !c.on && !vip(r.u)) {
        // qayta ochish: sinf va talaba chegarasi yana tekshiriladi (yopib-ochib 60 dan oshirib bo'lmasin)
        const L = (await clsList(S, r.s.tg)).filter(x => x.on);
        if (L.length >= LIM.cls) return { err: 'lim', k: 'cls' };
        if ((await studCount(S, [...L, { id: c.id, on: 1 }])) > LIM.stud) return { err: 'lim', k: 'stud' };
      }
      c.on = b.on ? 1 : 0;
    }
    await S.set('cls_' + c.id, c);
    await S.del(UCAT);
    return { ok: 1, cls: pubCls(c, ((await S.get('clsm_' + c.id)) || []).length) };
  },
  async 'web.cls.members'(S, b) {
    const r = await mine(S, b);
    if (r.err) return r;
    const M = (await S.get('clsm_' + r.c.id)) || [];
    // 16.11: ustozga Telegram ID chiqmaydi — tartib raqami (n) va qo'shilgan vaqt (ts); chiqarish shu juftlik bilan
    const list = await Promise.all(
      M.map(async (m, i) => ({ n: i + 1, ts: m.ts, name: await nameOfTg(S, m.tg, (await getUser(S, m.tg))?.name) })),
    );
    return { ok: 1, list };
  },
  async 'web.cls.kick'(S, b) {
    const r = await mine(S, b);
    if (r.err) return r;
    const m = b.n != null ? ((await S.get('clsm_' + r.c.id)) || [])[Number(b.n) - 1] : null;
    if (b.n != null && (!m || (b.ts != null && Number(b.ts) !== m.ts))) return { err: 'tg' }; // ro'yxat o'zgargan bo'lsa — boshqa talaba chiqib ketmasin
    const tg = m ? m.tg : Number(b.tg);
    if (!Number.isSafeInteger(tg)) return { err: 'tg' }; // b.tg — eski mijoz (shu reliz bilan o'chadi)
    await kvPull(S, 'clsm_' + r.c.id, '$.tg', tg);
    await kvPull(S, 'clsj_' + tg, '', r.c.id);
    return { ok: 1 };
  },
  async 'web.cls.info'(S, b) {
    // qo'shilish sahifasi: havola egasi ko'radi (kirishsiz)
    const kod = String(b.kod || '').toLowerCase();
    if (!KOD_RE.test(kod)) return { err: 'kod' };
    const id = await S.get('clsk_' + kod),
      c = id && (await S.get('cls_' + id));
    if (!c?.on) return { err: 'kod' };
    const u = await S.get('ust_' + c.tg);
    if (!ustOk(u)) return { err: 'kod' };
    return { ok: 1, nom: c.nom, fan: c.fan, ustoz: u.ism, n: ((await S.get('clsm_' + c.id)) || []).length };
  },
  async 'web.cls.join'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    if (!(await rl(S, 'cj:' + s.tg, 20, 3600))) return { err: 'slow' };
    const kod = String(b.kod || '').toLowerCase();
    if (!KOD_RE.test(kod)) return { err: 'kod' };
    const id = await S.get('clsk_' + kod),
      c = id && (await S.get('cls_' + id));
    if (!c?.on) return { err: 'kod' };
    const u = await S.get('ust_' + c.tg);
    if (!ustOk(u)) return { err: 'kod' };
    if (c.tg === s.tg) return { err: 'own' };
    const M = (await S.get('clsm_' + c.id)) || [];
    if (M.some(m => m.tg === s.tg)) return { ok: 1, id: c.id, nom: c.nom, have: 1 };
    const nf = await fioNeed(S, s.tg, b.name, s.name);
    if (nf?.err) return nf; // 12.11 (11-qaror): ustoz jurnalida to'liq ism-familiya (sinfda ro'yxat yo'q — so'rovsiz)
    if (!vip(u) && (await studCount(S, await clsList(S, c.tg))) >= LIM.stud) return { err: 'full' };
    await kvPush(S, 'clsm_' + c.id, { tg: s.tg, ts: now() });
    if (!vip(u) && (await studCount(S, await clsList(S, c.tg))) > LIM.stud) {
      await kvPull(S, 'clsm_' + c.id, '$.tg', s.tg);
      return { err: 'full' };
    } // bir vaqtda qo'shilganlar 60 dan oshirmasin
    await kvPull(S, 'clsj_' + s.tg, '', c.id);
    await kvPush(S, 'clsj_' + s.tg, c.id);
    if (!(await S.get('ref_' + s.tg))) await S.set('ref_' + s.tg, c.tg); // ulush — talabani birinchi olib kelgan ustozga
    return { ok: 1, id: c.id, nom: c.nom };
  },
  async 'web.cls.my'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const ids = (await S.get('clsj_' + s.tg)) || [];
    const list = (
      await Promise.all(
        ids.map(async id => {
          const c = await S.get('cls_' + id);
          if (!c?.on) return null;
          const u = await S.get('ust_' + c.tg);
          return { id: c.id, nom: c.nom, fan: c.fan, ustoz: u?.ism || '' };
        }),
      )
    ).filter(Boolean);
    return { ok: 1, list };
  },
  async 'web.cls.leave'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const id = String(b.id || '');
    if (!ID_RE.test(id)) return { err: 'id' };
    await kvPull(S, 'clsm_' + id, '$.tg', s.tg);
    await kvPull(S, 'clsj_' + s.tg, '', id);
    return { ok: 1 };
  },
};

// ---------- 4-bosqich: ustozlar katalogi va ustoz sahifasi (ochiq ustoz, ochiq sinflar — kirishsiz) ----------
const openCls = async (S, tg) => (await clsList(S, tg)).filter(c => c.on && c.ochiq);
const UCAT = 'ucat';
async function ustPub(S, u) {
  const C = await openCls(S, u.tg);
  return {
    kod: u.kod,
    ism: u.ism,
    ish: u.ish,
    ijt: u.ijt || [],
    cls: await Promise.all(
      C.map(async c => ({ nom: c.nom, fan: c.fan, kod: c.kod, n: ((await S.get('clsm_' + c.id)) || []).length })),
    ),
  };
}
// 16-poll (10): sinf kartasi — faol vazifa va o'rtacha ball; jurnal hisobi og'ir (D1 o'qish), shuning uchun clss_<id> da 30 daqiqa saqlanadi
// faol vazifa soni har safar jonli (kv, arzon); faqat o'rtacha ball keshlanadi. Bitta sinf xatosi dashboardni yiqitmaydi
async function clsStat(S, c) {
  try {
    const t = (await tasks(S, c.id)).filter(x => x.until > now()).length,
      k = 'clss_' + c.id,
      o = await S.get(k);
    if (o && now() - o.ts < 1800e3) return { t, avg: o.avg };
    const J = await journal(S, c, false),
      R = J.rows.filter(r => r.t.some(v => v != null) || r.l.some(v => v != null));
    const avg = R.length ? Math.round(R.reduce((a, r) => a + r.avg, 0) / R.length) : null;
    await S.set(k, { avg, ts: now() });
    return { t, avg };
  } catch (e) {
    console.error('clsStat', c.id, e?.stack || e);
    return {};
  }
}
Object.assign(PUBLIC_SINF, {
  async 'web.ust.on'(S, b) {
    // eski universitet ustozi (tg_user r='t'|'w') — ariza o'rniga ochiq sinflar darhol yoqiladi
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    if (await S.get('ust_' + s.tg)) return { ok: 1 };
    const u = await getUser(S, s.tg);
    if (!u || !['t', 'w'].includes(u.r) || u.st !== 'ok') return { err: 'noust' };
    await ustAdd(S, s.tg, { name: (u.name !== 'Shtab' && u.name) || s.name, ish: '', ijt: [] });
    return { ok: 1 }; // «Shtab» — bot admin akkauntiga yozgan texnik nom, ism emas
  },
  // 14.11 (8-poll): Premium — arizasiz, bir bosishda ustoz studiyasi (cheklov bepul ustoz bilan bir xil: LIM). Premium tugasa — 'kut' (web.ust.me)
  async 'web.ust.prem'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    if (await S.get('ust_' + s.tg)) return { ok: 1 };
    if (!(await ugPremium(S, s.tg))) return { err: 'prem' };
    if (!(await rl(S, 'up:' + s.tg, 5, 86400))) return { err: 'slow' };
    const name = await nameOfTg(S, s.tg, s.name);
    await ustAdd(S, s.tg, { name, ish: '', ijt: [], premOnly: 1, ochiq: 0 }); // ochiq: 0 — ustozlar katalogiga o'zi yoqmaguncha chiqmaydi
    await notifyTeachers(S, 'tAlert', { w: 'Ustoz', m: `⭐ Premium ustoz (arizasiz) qo‘shildi: ${name}` });
    return { ok: 1 };
  },
  async 'web.ust.list'(S) {
    // loginsiz va og'ir (har ustoz + sinflari + a'zolari) — 5 daqiqa keshlanadi; ustoz/sinf o'zgarsa tozalanadi
    const K = await S.get(UCAT);
    if (K && now() - K.ts < 300e3) return { ok: 1, list: K.list };
    const L = (await kvRange(S, 'ust_'))
      .map(x => parse(x.v))
      .filter(u => ustOk(u) && u.ochiq && u.kod)
      .slice(0, 100);
    const list = (await Promise.all(L.map(u => ustPub(S, u))))
      .filter(u => u.cls.length)
      .sort((a, b) => b.cls.length - a.cls.length);
    await S.set(UCAT, { ts: now(), list });
    return { ok: 1, list };
  },
  async 'web.ust.page'(S, b) {
    const kod = String(b.kod || '').toLowerCase();
    if (!KOD_RE.test(kod)) return { err: 'kod' };
    const tg = await S.get('ustk_' + kod),
      u = tg && (await S.get('ust_' + tg));
    if (!ustOk(u) || !u.ochiq) return { err: 'kod' };
    return { ok: 1, ...(await ustPub(S, u)) };
  },
});

// ---------- 3-bosqich: vazifa (gt_c<sinf>_<id> — sayt3 topshiriq mexanizmi), jurnal, sinf reytingi ----------
const DAY = 864e5;
async function tasks(S, id) {
  return (await kvRange(S, 'gt_c' + id + '_'))
    .map(x => parse(x.v))
    .filter(Boolean)
    .sort((a, c) => a.c - c.c);
}
async function lives(S, id) {
  return (await kvRange(S, 'clsl_' + id + '_'))
    .map(x => parse(x.v))
    .filter(Boolean)
    .sort((a, c) => a.ts - c.ts)
    .slice(-20);
}
// jurnal: a'zo × (vazifalar + jonli seminarlar); ball — to'g'ri javob ulushi (0–100), seminarda qatnashish ham ball
export async function journal(S, c, named = true) {
  // named=false — karta statistikasi uchun: ism (D1 o'qishi) kerak emas
  const M = (await S.get('clsm_' + c.id)) || [],
    T = await tasks(S, c.id),
    L = await lives(S, c.id);
  const R = {};
  for (const t of T)
    for (const x of await kvRange(S, 'gtr_' + t.id + '_')) {
      const p = parse(x.v);
      if (p) R[t.id + '_' + x.k.split('_').pop()] = p;
    }
  const rows = await Promise.all(
    M.map(async m => {
      const tc = T.map(t => {
        const p = R[t.id + '_' + m.tg];
        return p ? Math.round((p.best / Math.max(p.n, 1)) * 100) : null;
      });
      const lc = L.map(l => {
        const r = l.rows.find(x => x.tg === m.tg);
        return r ? (r.b ?? Math.round(r.s / Math.max(l.q * 10, 1))) : null;
      }); // b — 100 ballik baho (zanjir xonasi); eski yozuvlar: 1000 ball/savol → 0–100
      const all = [...tc, ...lc].filter(v => v != null),
        ball = all.reduce((a, v) => a + v, 0);
      return {
        tg: m.tg,
        name: named ? (await nameOfTg(S, m.tg, (await getUser(S, m.tg))?.name)) || 'Talaba' : '',
        t: tc,
        l: lc,
        ball,
        avg: all.length ? Math.round(ball / all.length) : 0,
      };
    }),
  );
  return {
    tasks: T.map(t => ({ id: t.id, title: t.title, gid: t.gid, until: t.until })),
    lives: L.map(l => ({ title: l.title, ts: l.ts })),
    rows,
  };
}
const short = n => {
  const [a, b] = String(n || '').split(' ');
  return b ? `${a} ${b[0]}.` : a || 'Talaba';
}; // reyting: ism + familiya bosh harfi

Object.assign(PUBLIC_SINF, {
  async 'web.cls.task.new'(S, b) {
    const r = await mine(S, b);
    if (r.err) return r;
    const m = await gameMeta(S, String(b.gid || ''));
    if (!m) return { err: 'gid' };
    const until = Number(b.until) || 0;
    if (until < now() + 600e3 || until > now() + 31 * DAY) return { err: 'until' };
    if ((await tasks(S, r.c.id)).length >= 40) return { err: 'max' };
    await S.del('clss_' + r.c.id);
    const id = now().toString(36) + rnd(3, 'abcdefghijkmnpqrstuvwxyz');
    await S.set('gt_c' + r.c.id + '_' + id, { id, gr: 'c' + r.c.id, cls: r.c.id, ...m, until, c: now(), by: r.u.ism });
    return { ok: 1, id };
  },
  async 'web.cls.task.del'(S, b) {
    const r = await mine(S, b);
    if (r.err) return r;
    const id = String(b.tid || '').replace(/[^a-z0-9]/g, '');
    await S.del('gt_c' + r.c.id + '_' + id);
    await S.del('clss_' + r.c.id);
    return { ok: 1 };
  },
  async 'web.cls.journal'(S, b) {
    const r = await mine(S, b);
    if (r.err) return r;
    const J = await journal(S, r.c);
    return { ok: 1, ...J, rows: J.rows.map(({ tg, ...x }, i) => ({ n: i + 1, ...x })) };
  }, // 16.11: tg ustozga chiqmaydi
  async 'web.cls.view'(S, b) {
    // talaba: sinf vazifalari va sinf reytingi
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const id = String(b.id || '');
    if (!ID_RE.test(id)) return { err: 'id' };
    const c = await S.get('cls_' + id);
    if (!c?.on || !((await S.get('clsm_' + id)) || []).some(m => m.tg === s.tg)) return { err: 'id' };
    const J = await journal(S, c),
      me = J.rows.find(x => x.tg === s.tg),
      u = await S.get('ust_' + c.tg);
    const rating = J.rows
      .slice()
      .sort((a, x) => x.ball - a.ball)
      .map((x, i) => ({ o: i + 1, name: short(x.name), ball: x.ball, me: x.tg === s.tg ? 1 : 0 }));
    return {
      ok: 1,
      nom: c.nom,
      fan: c.fan,
      ustoz: u?.ism || '',
      tasks: J.tasks.map((t, i) => ({ ...t, open: t.until > now() ? 1 : 0, my: me?.t[i] ?? null })),
      rating,
    };
  },
});

// Admin (sayt Admin paneli / Shtab tokeni): ustozlar ro'yxati, bloklash, VIP muddati
export const ADMIN_SINF = {
  async 'ust.list'(S) {
    const { results } = await S.db.prepare("SELECT v FROM kv WHERE k >= 'ust_' AND k < 'ust_￿'").all();
    const L = results
      .map(x => {
        try {
          return JSON.parse(x.v);
        } catch {
          return null;
        }
      })
      .filter(Boolean);
    return {
      ok: 1,
      list: await Promise.all(L.map(async u => ({ ...u, cls: ((await S.get('clsu_' + u.tg)) || []).length }))),
    };
  },
  async 'ust.block'(S, b) {
    const tg = Number(b.tg),
      u = await S.get('ust_' + tg);
    if (!u) return { err: 'none' };
    u.holat = b.blok ? 'blok' : 'ok';
    if (!b.blok) delete u.prem; // admin ochdi — endi Premiumga bog'liq emas
    await S.set('ust_' + tg, u);
    await S.del(UCAT);
    return { ok: 1, holat: u.holat };
  },
  async 'ust.vip'(S, b) {
    const tg = Number(b.tg),
      d = Math.max(0, Math.min(400, Number(b.days) | 0)),
      u = await S.get('ust_' + tg);
    if (!u) return { err: 'none' };
    u.vip_until = d ? Math.max(now(), Number(u.vip_until) || 0) + d * 864e5 : 0;
    await S.set('ust_' + tg, u);
    apSync(S, tg, !d);
    return { ok: 1, vip_until: u.vip_until };
  },
  async 'ust.pul'(S) {
    // to'lanadigan ulushlar (5-bosqich): balansi bor ustozlar
    const L = await pulList(S);
    return {
      ok: 1,
      list: await Promise.all(L.map(async p => ({ ...p, ism: (await S.get('ust_' + p.tg))?.ism || '' }))),
    };
  },
  async 'ust.pul.pay'(S, b) {
    // kartaga o'tkazildi — to'lanmagan qatorlar yopiladi
    const sum = await pulPay(S, Number(b.tg));
    return sum ? { ok: 1, sum } : { err: 'none' };
  },
};
