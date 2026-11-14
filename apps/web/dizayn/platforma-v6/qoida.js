/* ---------- 14.11 (3–5-poll): kirish qoidasi — butun sayt uchun bitta joy (docs/KIRISH-QOIDASI.md).
   Mehmon hamma narsani ko'radi; HARAKAT (boshlash, o'ynash, saqlash) bosilganda — kirish oynasi.
   Premium/VIP qismi ko'rinadi, belgi bilan; Premiumi yo'q foydalanuvchi bossa — tarif oynasi: nima beradi, narx, bitta «Sotib olish»
   (mavjud to'lov oqimi: Premium — data-pmpr, VIP — data-v7buy, st10/st7). ---------- */
// sof qaror (test: apps/api/test/qoida.unit.mjs). u = {guest, premium, vip}; t = '' | 'premium' | 'vip'. VIP Premiumni ham ochadi
function qoida(u, t) {
  if (u.guest) return 'kirish';
  if (t === 'vip' && !u.vip) return 'tarif';
  if (t === 'premium' && !u.premium && !u.vip) return 'tarif';
  return 'ok';
}
const qoidaMen = () => ({ guest: guest || !SES, premium: !!(ME.premium || ME.prem), vip: !!ME.vip });
function tarifM(t) {
  const r = TR10().find(x => x[0] === t) || TR10()[1];
  mdl(`<h3>${r[1]}</h3><p class="sub2"><b>${r[2]}</b> · ${r[3]}</p><ul style="list-style:none;padding:0;margin:12px 0 0;display:grid;gap:8px">${r[4].map(x => `<li style="display:flex;gap:8px">${ic2(I3.ok, 15)}${x}</li>`).join('')}</ul>` +
    `<div class="acts2" style="margin-top:16px"><button class="ghost" data-x>Yopish</button><button class="pill" ${t === 'vip' ? 'data-v7buy' : 'data-pmpr'}>Sotib olish</button></div>`);
}
// har sahifada alohida tekshiruv o'rniga: harakat('premium', () => …)
function harakat(t, fn) {
  const q = qoida(qoidaMen(), t || '');
  if (q === 'kirish') { login(true); return; }
  if (q === 'tarif') { tarifM(t); return; }
  fn?.();
}
// belgilangan elementlar: [data-h] ('' | premium | vip), Premium belgili kartalar (.pl9), A+ Premium variantlari [data-aplock], mashq tugmalari [data-m1s] (mehmon ham ko'radi)
document.addEventListener('click', e => {
  const b = e.target.closest('[data-h],.pl9,[data-aplock],[data-m1s]'); if (!b) return;
  const t = b.dataset.h ?? (b.classList.contains('pl9') || b.dataset.aplock != null ? 'premium' : '');
  if (qoida(qoidaMen(), t) === 'ok') return;
  e.preventDefault(); e.stopImmediatePropagation(); harakat(t);
}, true);
