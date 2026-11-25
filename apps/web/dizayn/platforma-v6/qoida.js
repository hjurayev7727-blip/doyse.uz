/* ---------- 14.11 (3–5-poll): kirish qoidasi — butun sayt uchun bitta joy (docs/KIRISH-QOIDASI.md).
   18.11 (10-poll, 1): mehmonga faqat Bosh ochiq; boshqa bo'lim ochilsa — Bosh + kirish oynasi, kirgach o'sha bo'limga o'tadi (pastda).
   Kirgan foydalanuvchi: HARAKAT (boshlash, o'ynash, saqlash) bosilganda — Premium/VIP tekshiruvi.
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
  const r = TR10().find(x => x.r === t) || TR10()[1];
  mdl(
    `<h3>${r.n}</h3><p class="sub2">${r.p ? `${NARX3(r.p, r.w)} ${r.per}` : '<b>Narx tez orada</b>'} · ${r.kim}</p><ul style="list-style:none;padding:0;margin:12px 0 0;display:grid;gap:8px">${r.L.map(x => `<li style="display:flex;gap:8px">${ic2(I3.ok, 15)}${x}</li>`).join('')}</ul>` +
      `<div class="acts2" style="margin-top:16px"><button class="ghost" data-x>Yopish</button><button class="pill" ${t === 'vip' ? 'data-v7buy' : 'data-pmpr'}>Sotib olish</button></div>`,
  );
}
// har sahifada alohida tekshiruv o'rniga: harakat('premium', () => …)
function harakat(t, fn) {
  const q = qoida(qoidaMen(), t || '');
  if (q === 'kirish') {
    login(true);
    return;
  }
  if (q === 'tarif') {
    tarifM(t);
    return;
  }
  fn?.();
}
// belgilangan elementlar: [data-h] ('' | premium | vip), Premium belgili kartalar (.pl9), A+ Premium variantlari [data-aplock], mashq tugmalari [data-m1s] (mehmon ham ko'radi)
document.addEventListener(
  'click',
  e => {
    const b = e.target.closest('[data-h]:not(#mdl),.pl9,[data-aplock],[data-m1s]');
    if (!b) return; // 17.11: #mdl ham data-h (ochilgan hash) oladi — oynadagi har bosish (X ham) kirishni qayta ochardi
    const t = b.dataset.h ?? (b.classList.contains('pl9') || b.dataset.aplock != null ? 'premium' : '');
    if (qoida(qoidaMen(), t) === 'ok') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    harakat(t);
  },
  true,
);

// 20.11 (poll): mehmon (sessiyasi yo'q) Bosh + 4 bo'limni ko'radi: Fanlar, Sertifikat (#/abituriyent + 4 savolli #/daraja), Kurslar, Studiya (#/ustoz). Qolgan manzil — Bosh + kirish oynasi, manzil eslab qolinadi va kirgach ochiladi.
// Mehmon bundle'ida bo'limlar yo'q: bo'lim ochilsa sahifa qayta yuklanadi — ldr.js manzilga qarab to'liq bundle'ni tanlaydi (build_site.py, MEHMON_OCHIQ bilan bir xil)
const MEHMON_OCHIQ =
  /^#\/(fanlar|talaba|doyse|darslar|abituriyent|milliy|daraja|kurs|akademiya|ekspert|ustoz)(\/|\?|$)/;
const mehmonmi = () => !SES && !sget('dy_web');
const _rtQ = route;
route = (...a) => {
  if (mehmonmi() && !/^(#\/?)?$/.test(location.hash)) {
    if (MEHMON_OCHIQ.test(location.hash)) {
      if (MEHMON) {
        location.reload();
        return;
      }
      _rtQ(...a);
      return;
    }
    sset('dy_keyin', location.hash);
    history.replaceState(null, '', location.pathname + location.search + '#/');
    _rtQ(...a);
    setTimeout(() => login(true), 0);
    return;
  }
  _rtQ(...a);
};
// mehmon Fanlarda jami 4 mavzuda mashq qiladi (brauzer xotirasida; serverga yozilmaydi — saveRes/resSave sessiyasiz hech narsa yubormaydi). 5-mavzu — kirish oynasi
const MM = () => {
  try {
    return JSON.parse(localStorage.getItem('dy_mm') || '[]');
  } catch {
    return [];
  }
};
document.addEventListener(
  'click',
  e => {
    const b = e.target.closest('[data-play]');
    if (!b || !mehmonmi()) return;
    const g = BY[b.dataset.play],
      k = g && g.fan + '/' + g.t,
      L = MM();
    if (!k || L.includes(k)) return;
    if (L.length >= 4) {
      e.preventDefault();
      e.stopImmediatePropagation();
      login(true);
      return;
    }
    try {
      localStorage.setItem('dy_mm', JSON.stringify([...L, k]));
    } catch {
      /* xotira yopiq: cheklov ishlamaydi, natija baribir saqlanmaydi */
    }
  },
  true,
);
const _bootQ = boot;
boot = f => {
  // kirish tugagach (boot(true)) — eslab qolingan bo'limga
  _bootQ(f);
  if (f && SES && MEHMON) {
    // mehmon bundle'ida bo'limlar yo'q — eslab qolingan manzil bilan to'liq bundle'ni yuklaymiz
    const k = sget('dy_keyin');
    sset('dy_keyin', null);
    if (k) location.hash = k;
    location.reload();
    return;
  }
  if (f && SES) login(false); // Telegram ichidagi avto-kirish (ustoz.js tg_init) oynani yopmaydi — cheklov ochgan oyna qolib ketmasin
  const k = sget('dy_keyin');
  if (f && SES && k) {
    sset('dy_keyin', null);
    location.hash = k;
  }
};
