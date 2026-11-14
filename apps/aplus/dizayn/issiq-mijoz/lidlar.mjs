// Issiq lidlarga shaxsiy xabar (Sulton Juraev nomidan): node lidlar.mjs [--yes]
//  A — chegirmasi bor va to'lov sahifasini ochgan · B — faqat faol chegirma · C — to'lov sahifasini ochgan, chegirma tugagan
// Oluvchilar sent.json ga yoziladi, takror yuborilmaydi.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import postgres from "postgres";
const DIR = dirname(fileURLToPath(import.meta.url));
for (const l of readFileSync(join(DIR, "../../.env.local"), "utf8").split("\n")) { const m = /^([A-Z_]+)=(.*)$/.exec(l.trim()); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, ""); }
const YES = process.argv.includes("--yes");
const SQL = `
select p.telegram_id, p.full_name, p.discount_code code, p.discount_pct pct, p.discount_until until,
  case when p.discount_until>now() and p.checkout_kind='premium' and p.checkout_at>now()-interval '4 days' then 'A'
       when p.discount_until>now() then 'B' else 'C' end seg
from profiles p
where p.telegram_id is not null and coalesce(p.bot_enabled,true) and p.blocked_at is null and p.role<>'admin' and p.full_name <> 'Jo''rayev Sulton'
  and not exists (select 1 from subscriptions s where s.user_id=p.id and s.ends_at>now())
  and (p.discount_until>now() or (p.checkout_kind='premium' and p.checkout_at>now()-interval '4 days'))
order by seg, p.full_name`;
// C: tugagan chegirmani 24 soatga qayta yoqish (faqat --yes da)
const REVIVE = `update profiles set discount_until=now()+interval '24 hours', discount_reminded_until=null where telegram_id = any($1::bigint[]) and discount_pct is not null`;
const L = "A-Za-zА-Яа-яЁёЎўҚқҒғҲҳ", OK = new RegExp(`^[${L}][${L}ʻʼ‘’'\`]+$`);
const SUR = /(ov|ev|ova|eva|yev|yeva|ова|ева|ов|ев)$/i;
const first = (n) => { const w = (n || "").trim().split(/\s+/).filter((x) => OK.test(x)); if (!w.length) return null; const f = w.length > 1 && SUR.test(w[0]) && !SUR.test(w[1]) ? w[1] : w[0]; return f[0] === f[0].toUpperCase() && f[0] !== f[0].toLowerCase() ? f : null; };
const hi = (n) => { const f = first(n); return f ? `Assalomu alaykum, ${f}!` : "Assalomu alaykum!"; };
const som = (n) => `${Math.round(n / 100) * 100}`.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const left = (u) => { const m = Math.max(0, Math.floor((Date.parse(u) - Date.now()) / 60000)), h = Math.floor(m / 60); return h >= 48 ? `${Math.floor(h / 24)} kun` : h >= 1 ? `${h} soat` : `${m} daqiqa`; };
const prices = (pct) => `💎 «Sertifikatgacha» (imtihon kunigacha): <s>99 000</s> <b>${som(99000 * (1 - pct / 100))} so‘m</b>
💎 1 oylik: <s>49 000</s> <b>${som(49000 * (1 - pct / 100))} so‘m</b>`;
function text(r) {
  if (r.seg === "A") return `${hi(r.full_name)} Sulton Juraevman 👋

Premium’ni olish uchun to‘lov bosqichigacha borgan ekansiz, lekin oxiriga yetmadi. Biror joyda qiyinchilik chiqdimi?

Sizdagi <b>−${r.pct}%</b> chegirma hali amal qilyapti — tugashiga <b>${left(r.until)}</b> qoldi:
${prices(r.pct)}

Eng oson yo‘li — Payme: chek yuborish shart emas, Premium darhol ochiladi. Savolingiz bo‘lsa, «Ustozga yozish» tugmasini bosing — o‘zim javob beraman.`;
  if (r.seg === "B") return `${hi(r.full_name)} Sulton Juraevman 👋

Sizga ajratilgan <b>−${r.pct}%</b> chegirma hali faol, lekin tugashiga <b>${left(r.until)}</b> qoldi:
${prices(r.pct)}

Premium’da cheksiz aqlli mashq, 10 ta tayyor imtihon varianti, har bir sinovdan keyin izoh va mavzular tahlili, AI ustoz tushuntirishi bor — sertifikat imtihoniga tizimli tayyorlanasiz.

To‘lov Payme orqali bir zumda bo‘ladi, Premium darhol ochiladi.`;
  return `${hi(r.full_name)} Sulton Juraevman 👋

Yaqinda Premium’ni olish uchun to‘lov sahifasigacha borgan ekansiz, lekin to‘lov yakunlanmadi — chegirmangiz ham shu orada tugab qoldi.

Shuning uchun <b>−${r.pct}%</b> chegirmangizni <b>yana 24 soatga</b> qayta yoqib qo‘ydim:
${prices(r.pct)}

Eng oson yo‘li — Payme: chek yuborish shart emas, Premium darhol ochiladi. Biror joyda qiyinchilik chiqsa, «Ustozga yozish» tugmasini bosing — o‘zim yordam beraman.`;
}
const kb = (r) => ({ inline_keyboard: [
  [{ text: `💎 Premium’ni −${r.pct}% bilan olish`, url: "https://t.me/aplushuquq_bot?startapp=premium" }],
  [{ text: "✍️ Ustozga yozish", callback_data: "sp:op" }],
] });
const db = postgres(process.env.DATABASE_URL, { max: 1, prepare: false });
const rows = (await db.unsafe(SQL)).filter((r) => r.pct);
const revive = rows.filter((r) => r.seg === "C").map((r) => String(r.telegram_id));
if (YES && revive.length) console.log("C qayta yoqildi:", (await db.unsafe(REVIVE, [revive])).count);
await db.end();
const logPath = join(DIR, "sent.json");
const sent = existsSync(logPath) ? JSON.parse(readFileSync(logPath, "utf8")) : [];
const done = new Set(sent.map((s) => String(s.id)));
const list = rows.filter((r) => !done.has(String(r.telegram_id)));
const by = {}; for (const r of list) (by[r.seg] ??= []).push(r);
for (const [s, rs] of Object.entries(by)) console.log(`\n===== ${s}: ${rs.length}\n--- namuna (${rs[0].full_name}):\n${text(rs[0])}`);
if (!YES) process.exit();
let ok = 0, fail = 0;
for (const r of list) {
  const res = await (await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: Number(r.telegram_id), text: text(r), parse_mode: "HTML", reply_markup: kb(r) }) })).json();
  res.ok ? ok++ : fail++;
  sent.push({ id: String(r.telegram_id), at: new Date().toISOString(), seg: r.seg, ok: res.ok, err: res.ok ? undefined : res.description });
  writeFileSync(logPath, JSON.stringify(sent, null, 1));
  await new Promise((s) => setTimeout(s, 120));
}
console.log("yuborildi", ok, "· xato", fail);
