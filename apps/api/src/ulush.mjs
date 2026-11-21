// Ustoz ulushi — sof mantiq (D1/Cloudflare importsiz: test/ustpul.unit.mjs oddiy node da yuradi). Chaqiruv: premium.mjs orderPaid → ustpul.mjs.
import { now } from './util.mjs';

export const VIP = { narx: 49990, kun: 30, ulush: 0.2 };

// Ulush daftari — D1: har buyurtma bitta qator (kv dagi «o'qi-o'zgartir-yoz» ikki to'lov bir vaqtda kelsa bittasini yo'qotardi)
const SQL =
  'CREATE TABLE IF NOT EXISTS ustpul (oid TEXT PRIMARY KEY, ust INTEGER NOT NULL, tg INTEGER, sum INTEGER NOT NULL, ts INTEGER NOT NULL, paid INTEGER NOT NULL DEFAULT 0)';
const tayyor = new WeakSet(); // har D1 ulanishi uchun bir marta
async function jadval(S) {
  if (!tayyor.has(S.db)) {
    await S.db.prepare(SQL).run();
    tayyor.add(S.db);
  }
  return S.db;
}

// Premium to'lovi tasdiqlandi (orderPaid): talabani ref_<tg> dagi ustozga 20% yoziladi; bitta buyurtma — bir marta (oid PRIMARY KEY).
// 12.11 28-poll: FAQAT talabaning birinchi to'lovidan (shu talaba uchun qator bo'lsa — yozilmaydi; shart INSERT ichida — ikki to'lov bir vaqtda kelsa ham bittasi); bloklangan ustozga yozilmaydi
export async function ulush(S, o, tg) {
  if (!tg || !(o.amount > 0) || o.method === 'admin' || o.method === 'stars') return;
  const ref = await S.get('ref_' + tg);
  if (!ref || (await S.get('ust_' + ref))?.holat === 'blok') return;
  await (await jadval(S))
    .prepare(
      'INSERT INTO ustpul (oid, ust, tg, sum, ts) SELECT ?1, ?2, ?3, ?4, ?5 WHERE NOT EXISTS (SELECT 1 FROM ustpul WHERE tg = ?3) ON CONFLICT(oid) DO NOTHING',
    )
    .bind(String(o.id), ref, tg, Math.round(o.amount * VIP.ulush), now())
    .run();
}
// To'lanmagan ulush: { bal, n }
export async function pulOf(S, tg) {
  const r = await (await jadval(S))
    .prepare('SELECT COALESCE(SUM(sum), 0) bal, COUNT(*) n FROM ustpul WHERE ust = ? AND paid = 0')
    .bind(tg)
    .first();
  return { bal: r?.bal || 0, n: r?.n || 0 };
}
export const pulList = async S =>
  (
    await (
      await jadval(S)
    )
      .prepare('SELECT ust tg, SUM(sum) bal, COUNT(*) n FROM ustpul WHERE paid = 0 GROUP BY ust')
      .all()
  ).results || [];
// Kartaga o'tkazildi: faqat shu paytgacha yozilgan qatorlar yopiladi — bir vaqtda tushgan yangi ulush yo'qolmaydi
export async function pulPay(S, tg) {
  const r = await (await jadval(S))
    .prepare('UPDATE ustpul SET paid = ? WHERE ust = ? AND paid = 0 RETURNING sum')
    .bind(now(), tg)
    .all();
  return (r.results || []).reduce((a, x) => a + x.sum, 0);
}
// VIP muddati: bitta buyurtma bir marta uzaytiradi (vip_oid) — ikki tasdiq bir vaqtda kelsa ham, uzilishdan keyingi takrorda ham
export async function vipOch(S, tg, oid, kun) {
  const u = await S.get('ust_' + tg);
  if (!u) {
    // 12.11 28-poll: VIP hammaga — ustoz bo'lmagan akkauntga vip_<tg> = { until, oid }
    const v = (await S.get('vip_' + tg)) || {};
    if (v.oid !== oid) {
      v.until = Math.max(now(), Number(v.until) || 0) + kun * 864e5;
      v.oid = oid;
      await S.set('vip_' + tg, v);
    }
    return { vip_until: v.until };
  }
  if (u.vip_oid !== oid) {
    u.vip_until =
      Math.max(now(), Number(u.vip_until) || 0, Number((await S.get('vip_' + tg))?.until) || 0) + kun * 864e5;
    u.vip_oid = oid;
    await S.set('ust_' + tg, u);
  }
  return u;
}
