// 14.11 (monorepo): ushlanmagan server xatosi → egasiga Telegram xabari.
// Egasi — SAYT_ADMINS dagi birinchi Telegram ID. BOT_TOKEN yo'q yoki MUTE="1" bo'lsa jim (sinovda BOT_TOKEN hech qachon yo'q).
// Bir xil xato (joy + amal + matn) 1 soatda 1 marta: D1 `kv` dagi `xt_<xesh>` qatori atomik yangilanadi —
// bir vaqtda kelgan ikki so'rovdan faqat bittasi yuboradi. Xabarda so'rov tanasi, ism, telefon, token yo'q.
const SOAT = 3600e3;

// xato matnidagi shaxsiy ma'lumot ehtimoli: email, uzun raqamlar (telefon, karta, Telegram ID), uzun tokenlar
export const tozala = s =>
  String(s)
    .replace(/\S+@\S+\.\S+/g, '[email]')
    .replace(/[A-Za-z0-9_-]{32,}/g, '[kalit]')
    .replace(/\+?\d[\d\s-]{6,}\d/g, '[raqam]')
    .slice(0, 300);

// FNV-1a — kalit uchun qisqa xesh (kripto shart emas)
const xesh = s => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
};

export async function xatoTg(env, joy, amal, e, t = Date.now()) {
  try {
    const egasi = String(env?.SAYT_ADMINS || '')
      .split(/[\s,]+/)
      .find(Boolean);
    if (!egasi || !env.BOT_TOKEN || env.MUTE === '1' || !env.DB) return false;
    const m = tozala(e?.message || e),
      a = tozala(amal || '?').slice(0, 60);
    const k = 'xt_' + xesh(`${joy}|${a}|${m}`);
    const r = await env.DB.prepare(
      'INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v WHERE CAST(kv.v AS INTEGER) < ?',
    )
      .bind(k, String(t), t - SOAT)
      .run();
    if (!r.meta?.changes) return false;
    await env.DB.prepare("DELETE FROM kv WHERE k >= 'xt_' AND k < 'xt_~' AND CAST(v AS INTEGER) < ?")
      .bind(t - 864e5)
      .run(); // 1 kundan eski belgilar
    const text = `⚠️ DOYSE server xatosi\nQayerda: ${joy}\nAmal: ${a}\nXato: ${m}\n(bir xil xato 1 soatda 1 marta)`;
    const res = await fetch((env.TG_API || 'https://api.telegram.org') + '/bot' + env.BOT_TOKEN + '/sendMessage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: egasi, text, disable_web_page_preview: true }),
    });
    return res.ok;
  } catch (x) {
    console.error('xatoTg', x?.stack || x);
    return false;
  }
}
