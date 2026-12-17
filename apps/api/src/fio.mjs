// 12.11 (11-qaror): guruh yoki sinfga qo'shilishda to'liq ism-familiya bir marta so'raladi. Akkauntga: kv fio_<tg> {name, ts, src?}.
// src 'reg' — Mini App ro'yxatida o'zi yozgan to'liq ism (qayta so'ralmaydi, lekin bir martalik tuzatish saqlanadi).
// Eski «bir marta tuzatish» (mem.nch) ham tasdiqlangan ism hisoblanadi. Sayt (Telegram ko'rinadigan ismi) — so'raladi.
import { now, studentName } from './util.mjs';
import { canonName, translit } from './names.mjs';
import { memsOfTg, memSet } from './mem.mjs';

export const fioClean = v => {
  const n = canonName(studentName(translit(String(v || '').slice(0, 60))));
  return n && n.split(' ').length >= 2 ? n : '';
};
const nchOf = async (S, tg) => (await memsOfTg(S, tg)).some(m => m.nch);
export const fioDone = async (S, tg) => !!(await S.get('fio_' + tg)) || nchOf(S, tg); // qo'shilishda so'rash kerakmi
export const fioUsed = async (S, tg) => ((await S.get('fio_' + tg)) || { src: 'reg' }).src !== 'reg' || nchOf(S, tg); // bir martalik tuzatish ishlatilganmi
export async function fioReg(S, tg, name) {
  await S.db
    .prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)')
    .bind('fio_' + tg, JSON.stringify({ name, ts: now(), src: 'reg' }))
    .run();
  S.cache.delete('fio_' + tg);
}
// Tasdiqlangan ism hamma joyga: fan profillari, tg_user, to'lovlar. Faqat bir marta: yangi yoki 'reg' yozuv ustiga (bir vaqtda ikki so'rov — bittasi)
export async function fioSet(S, tg, name) {
  const r = await S.db
    .prepare(
      "INSERT INTO kv (k, v) VALUES (?1, ?2) ON CONFLICT(k) DO UPDATE SET v = excluded.v WHERE json_extract(kv.v, '$.src') = 'reg'",
    )
    .bind('fio_' + tg, JSON.stringify({ name, ts: now() }))
    .run();
  S.cache.delete('fio_' + tg);
  if (!r.meta.changes) return false;
  for (const m of await memsOfTg(S, tg)) await memSet(S, { ...m, name, nch: 1 });
  await S.db.prepare('UPDATE tg_user SET name = ? WHERE tg = ?').bind(name, tg).run();
  await S.db.prepare('UPDATE pay SET name = ? WHERE pk IN (SELECT pk FROM mem WHERE tg = ?)').bind(name, tg).run();
  return true;
}
// Qo'shilish so'rovida: ism tasdiqlanmagan bo'lsa — b.name dan oladi. Qaytaradi: null (avval tasdiqlangan), { name } (hozir yozildi) yoki { err }
export async function fioNeed(S, tg, raw, cur) {
  if (await fioDone(S, tg)) return null;
  const name = fioClean(raw);
  if (!name) return { err: raw ? 'name' : 'fio', name: cur || '' };
  await fioSet(S, tg, name);
  return { name };
}
export const nameOfTg = async (S, tg, uName) => (await S.get('fio_' + tg))?.name || uName || '';

// 17.12 (Sultan karta 15–16): Creator nomi — profildagi ism-familiya. «Shtab» (bot admin kodi) hech qachon chiqmaydi.
const texnik = n => !n || /^shtab$/i.test(String(n).trim());
export async function creatorIsmi(S, tg, sName) {
  if (!tg) return texnik(sName) ? '' : sName;
  const f = (await S.get('fio_' + tg))?.name;
  if (!texnik(f)) return f;
  const u = await S.db
    .prepare('SELECT name FROM tg_user WHERE tg = ?')
    .bind(tg)
    .first()
    .catch(() => null);
  if (!texnik(u?.name)) return u.name;
  if (!texnik(sName)) return sName;
  const m = await S.db
    .prepare("SELECT name FROM mem WHERE tg = ? AND name <> '' AND lower(name) <> 'shtab' LIMIT 1")
    .bind(tg)
    .first()
    .catch(() => null);
  return m?.name || '';
}
export const texnikIsm = texnik;
