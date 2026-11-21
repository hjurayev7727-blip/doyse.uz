// v10: talaba tokeni (Telegram Mini App orqali kirganda PIN o'rniga). kv: sk_<xesh> = {tg, pk, gr, name, exp}
import { now, sha, rnd } from './util.mjs';
import { contentGr, memPut, memOf as memOfC } from './mem.mjs';

const TTL = 30 * 864e5;
export async function stokIssue(S, u) {
  const tok = rnd(40, 'abcdefghijklmnopqrstuvwxyz0123456789');
  await S.set('sk_' + (await sha(tok)), { tg: u.tg, pk: u.pk, gr: u.gr, name: u.name, exp: now() + TTL });
  return tok;
}
export async function stokGet(S, tok) {
  if (typeof tok !== 'string' || tok.length < 30 || tok.length > 60) return null;
  // v31: token va a'zolik — bitta so'rovda (guruh/ism/jamoa har doim a'zolikdan: token chiqarilgandan keyin guruhga qo'shilgan bo'lsa ham to'g'ri)
  const k = 'sk_' + (await sha(tok));
  if (!S.cache.has(k)) {
    const r = await S.db
      .prepare(
        "SELECT kv.v, m.pk, m.tg, m.fan, m.gr, m.name, m.team, m.nch, m.ts FROM kv LEFT JOIN mem m ON m.pk = json_extract(kv.v, '$.pk') WHERE kv.k = ?",
      )
      .bind(k)
      .first();
    S.put(k, r?.v);
    const sp = S.cache.get(k)?.pk;
    if (sp)
      memPut(
        S,
        r.pk
          ? { pk: r.pk, tg: r.tg, fan: r.fan, gr: r.gr, name: r.name, team: r.team, nch: r.nch, ts: r.ts }
          : { pk: sp, none: 1 },
      );
  }
  const s = await S.get(k);
  if (!s || !(s.exp > now())) return null;
  const m = s.ko ? null : await memOfC(S, s.pk);
  return m ? { ...s, gr: contentGr(m), name: m.name, team: m.team || '', fan: m.fan, sgr: m.gr || '' } : s;
}
// Talaba Telegram bog'lanishi o'zgarganda (ism/guruh) — uning barcha tokenlari bekor
export async function stokDropFor(S, tg) {
  await S.db
    .prepare("DELETE FROM kv WHERE (k >= 'sk_' AND k < 'sk_\uffff') AND json_extract(v, '$.tg') = ?")
    .bind(tg)
    .run();
  S.cache.clear();
}
