/* ---------- 10.11 kech (8-poll, 1–6): ochiq platforma — «Ustoz bo'lish» blankasi va Admin paneldagi arizalar.
   Server: web.ustoz.ariza / web.ustoz.holat (src/ariza.mjs); ko'rib chiqish — tch.reqs / tch.approve / tch.reject (bot bilan umumiy). ---------- */
let UA6 = null,
  UA6L = 0;
function ua6Load() {
  if (UA6L || guest || !SES) return;
  UA6L = 1;
  api({ a: 'web.ustoz.holat', token: SES }).then(r => {
    UA6 = r.ok ? r : {};
    UA6L = 0;
    if (location.hash.startsWith('#/ustoz')) route();
  });
}
const fld6 = (k, n, h, typ = 'text', x = '') =>
  `<label class="yf3"><b>${n}</b>${h ? `<small>${h}</small>` : ''}<input data-ua="${k}" type="${typ}" ${x}></label>`;
function ariza6() {
  if (guest)
    return '<p>Ariza berish uchun avval kiring.</p><button class="bn3 bp3" data-login>Telegram bilan kirish</button>';
  if (!UA6) {
    ua6Load();
    return '<p class="nt3">Yuklanmoqda…</p>';
  }
  if (UA6.ariza)
    return `<div class="dyx3"><span>${ic2(I3.ok, 18)}</span><p><b>Arizangiz ko‘rib chiqilmoqda.</b> Tasdiqlangach Telegram’ga xabar keladi va ustoz vositalari shu yerda ochiladi.</p></div>`;
  return (
    `<form class="ua6" data-ua6>${fld6('name', 'Ism va familiya', '', 'text', 'maxlength="60" autocomplete="name" required')}${fld6('tel', 'Telefon', 'Masalan: 90 123 45 67', 'tel', 'maxlength="20" autocomplete="tel" required')}` +
    `${fld6('ish', 'Ish joyi', 'OTM, kollej, maktab yoki o‘quv markazi', 'text', 'maxlength="120" autocomplete="organization" required')}` +
    `${fld6('ijt1', 'Telegram kanal yoki Instagram', 'https://t.me/... yoki https://instagram.com/...', 'url', 'maxlength="120"')}${fld6('ijt2', 'Yana 1 ta havola', 'Ixtiyoriy', 'url', 'maxlength="120"')}` +
    `<label class="yf3"><b>Hamkorlik taklifi</b><small>Reklama, birgalikda kurs yoki boshqa g‘oya. Ixtiyoriy</small><textarea data-ua="taklif" rows="3" maxlength="500"></textarea></label>` +
    `<p class="nt3">Premium foydalanuvchilar uchun ustoz vositalari tezroq ochiladi. Bepul ustoz: 2 sinf, 60 talaba, AI oyiga 20 marta. VIP: cheklovsiz.</p>` +
    `<p class="er6" id="ua6e" aria-live="polite"></p><button class="bn3 bp3" type="submit">Arizani yuborish${ic2(I3.go, 16)}</button></form>`
  );
}
const E6 = {
  name: 'Ism va familiyani to‘liq yozing.',
  tel: 'Telefon raqamini tekshiring.',
  ish: 'Ish joyini yozing.',
  slow: 'Bugun ariza yuborilgan. Ertaga qayta urinib ko‘ring.',
  have: 'Siz allaqachon ustozsiz.',
  auth: 'Avval kiring.',
};
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-ua6]');
  if (!f) return;
  e.preventDefault();
  const v = k => f.querySelector(`[data-ua="${k}"]`)?.value || '',
    btn = f.querySelector('[type=submit]');
  btn.disabled = true;
  api({
    a: 'web.ustoz.ariza',
    token: SES,
    name: v('name'),
    tel: v('tel'),
    ish: v('ish'),
    ijt: [v('ijt1'), v('ijt2')].filter(Boolean),
    taklif: v('taklif'),
  }).then(r => {
    btn.disabled = false;
    if (r.ok) {
      UA6 = { ok: 1, ariza: { ts: Date.now() } };
      route();
      return;
    }
    $('ua6e').textContent = E6[r.err] || 'Yuborilmadi. Qayta urinib ko‘ring.';
  });
});

/* Ustoz bo'limi: ustoz bo'lmaganga — blanka, ustozga — vositalar (st4 kartalari) */
const _ust6 = V.ustoz;
V.ustoz = a => {
  if (a?.[1] === 'ariza' || (!guest && WHO && !WHO.creator && !WHO.staff))
    return page4('Ustoz bo‘lish', [], `<section class="sb4x">${ariza6()}</section>`);
  return _ust6(a);
};
