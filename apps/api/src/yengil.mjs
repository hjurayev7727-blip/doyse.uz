// 15.11.2026 (12-poll, 9–12-savollar): yengilliklar va video ichidagi savollar natijasi.
// kv: yng_<tg>  talaba sozlamasi { tts, kir, big } (0|1) — talaba o'zi Profilda yoqadi
//     yngk_<tg> qo'shimcha vaqt { k: 1.5, by: ustoz tg } — ustoz o'z ochiq sinfidagi talabaga beradi
//     vida_<ref>_<tg> video ichidagi savollar: { n, t: eng uzoq ko'rilgan soniya, a: { i: 1|0 }, ts }; ref — c_<vidc id> (Creator videosi) yoki k_<mavzu>
// R2 (VID): tts/<h>.mp3 — savol yoki variant ovozi (scripts/tts-yasash.mjs yasaydi), h = ttsHash(matn)
import { who } from './sayt.mjs';
import { now } from './util.mjs';
import { ugTeacher, kvRange, parse } from './sayt3.mjs';
import { rl } from './sayt4.mjs';

export const K_EXTRA = 1.5,
  TTS_MAX = 400e3;
const REF_RE = /^(c_[a-z0-9]{1,12}|k_[a-z0-9]{1,12}-[a-z0-9]{1,12})$/,
  CLS_RE = /^c:[a-z0-9]{8}$/,
  H_RE = /^[0-9a-f]{16}$/;
const bit = v => (v ? 1 : 0);
export const cleanOpt = o => ({ tts: bit(o?.tts), kir: bit(o?.kir), big: bit(o?.big) });
// ovoz kaliti: savol va har variant ALOHIDA (variantlar har chaqiruvda aralashadi — oyinGet); mijoz (yengil.js) va skript (scripts/tts-yasash.mjs) ham shunday hisoblaydi
export const ttsText = t =>
  String(t ?? '')
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .trim();
export async function ttsHash(t) {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-1', new TextEncoder().encode(ttsText(t))));
  return Array.from(d.slice(0, 8), x => x.toString(16).padStart(2, '0')).join('');
}
// video natijasi: bir talaba — bir yozuv; t faqat oshadi, javob birinchi bosishda qotadi
export function vidMerge(old, i, ok, t, n) {
  const r = {
    n: String(n || old?.n || 'Talaba').slice(0, 60),
    t: Math.max(old?.t || 0, Math.min(36000, Math.max(0, Math.round(Number(t) || 0)))),
    a: { ...(old?.a || {}) },
    ts: now(),
  };
  if (Number.isInteger(i) && i >= 0 && i < 50 && r.a[i] == null) r.a[i] = bit(ok);
  return r;
}

export const PUBLIC_YENGIL = {
  async 'web.yng.me'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    return { ok: 1, o: cleanOpt(await S.get('yng_' + s.tg)), k: (await S.get('yngk_' + s.tg))?.k || 1 };
  },
  async 'web.yng.set'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const o = cleanOpt(b.o);
    await S.set('yng_' + s.tg, o);
    return { ok: 1, o };
  },
  // ustoz: o'z ochiq sinfi a'zosiga qo'shimcha vaqt (k: 1 | 1.5); k yuborilmasa — joriy holat
  async 'web.yng.k'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const c = String(b.c || ''),
      tg = Number(b.tg) || 0;
    if (!CLS_RE.test(c) || !tg) return { err: 'id' };
    const cls = await S.get('cls_' + c.slice(2));
    if (!cls || cls.tg !== s.tg) return { err: 'role' };
    if (!((await S.get('clsm_' + cls.id)) || []).some(m => m.tg === tg)) return { err: 'id' };
    if (b.k === undefined) return { ok: 1, k: (await S.get('yngk_' + tg))?.k || 1 };
    if (Number(b.k) > 1) await S.set('yngk_' + tg, { k: K_EXTRA, by: s.tg });
    else await S.del('yngk_' + tg);
    return { ok: 1, k: Number(b.k) > 1 ? K_EXTRA : 1 };
  },
  // savol ovozi: R2 dan; yo'q bo'lsa — none (mijoz tugmani yashiradi)
  async 'web.yng.tts'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const h = String(b.h || '');
    if (!H_RE.test(h)) return { err: 'h' };
    if (!S.env?.VID) return { err: 'none' };
    if (!(await rl(S, 'tts:' + s.tg, 300, 3600))) return { err: 'slow' };
    const o = await S.env.VID.get('tts/' + h + '.mp3');
    if (!o || o.size > TTS_MAX) return { err: 'none' };
    const u = new Uint8Array(await o.arrayBuffer());
    let bin = '';
    for (let i = 0; i < u.length; i += 0x8000) bin += String.fromCharCode(...u.subarray(i, i + 0x8000));
    return { ok: 1, src: 'data:audio/mpeg;base64,' + btoa(bin) };
  },
  // talaba: video ichidagi savolga javob yoki ko'rish holati (i yo'q — faqat t)
  async 'web.vid.ans'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const ref = String(b.v || '');
    if (!REF_RE.test(ref)) return { err: 'v' };
    if (!(await rl(S, 'vida:' + s.tg, 240, 3600))) return { err: 'slow' };
    const k = 'vida_' + ref + '_' + s.tg,
      i = b.i == null ? -1 : Number(b.i);
    await S.set(k, vidMerge(await S.get(k), i, b.ok, b.t, s.name));
    return { ok: 1 };
  },
  // ustoz (video egasi): kim ko'rdi, qayergacha, qaysi savolga qanday javob berdi
  async 'web.vid.stats'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const id = String(b.id || '')
        .replace(/[^a-z0-9]/g, '')
        .slice(0, 12),
      v = await S.get('vidc_' + id),
      T = await ugTeacher(S, s.tg);
    if (!v || !T || v.tid !== T.id) return { err: 'own' }; // shortcut: umumiy katalog videolari (k_) statistikasi yo'q — egasi admin; kerak bo'lsa admin panelga
    const rows = (await kvRange(S, 'vida_c_' + id + '_'))
      .map(x => parse(x.v))
      .filter(Boolean)
      .sort((a, c) => c.ts - a.ts);
    return {
      ok: 1,
      qs: (v.qs || []).map(q => ({ at: q.at, q: q.q })),
      rows: rows.map(r => ({ n: r.n, t: r.t, a: r.a, ts: r.ts })),
    };
  },
};
