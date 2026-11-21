/* ---------- 14.11 (8-poll): 1) telefonda pastki panel (Bosh · Sertifikat · Fanlar · Kurslar · Studiya); menyudagi «Bosh» — st4.js nav4.
   2) Ustoz studiyasi hammaga ko'rinadi: ustoz bo'lmagan (va mehmon) — namuna rejimida. Ko'rish ochiq, amal tugmasi — qulf oynasi:
      mehmon → Kirish; Premium → bir bosishda ochish (web.ust.prem); qolganlar → ariza (bepul) yoki Premium. ---------- */
const BB14 = [
  ['', 'Bosh', '#/', '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'],
  [
    'abt',
    'Sertifikat',
    '#/abituriyent',
    '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-4.5"/>',
  ],
  ['tal', 'Fanlar', '#/talaba', '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5M8 8h7"/>'],
  ['eks', 'Kurslar', '#/ekspert', '<circle cx="12" cy="9" r="5"/><path d="M9 13.5L8 21l4-2 4 2-1-7.5"/>'],
  ['ust', 'Studiya', '#/ustoz', '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M12 16v4M8 20h8"/>'],
];
const bbPaint14 = () => {
  let n = document.querySelector('.bb14');
  if (!n) {
    n = document.createElement('nav');
    n.className = 'bb14 lg-s';
    n.setAttribute('aria-label', 'Asosiy menyu');
    document.body.appendChild(n);
  }
  const c = rlNow4(),
    home = /^#?\/?$/.test(location.hash);
  n.innerHTML = BB14.map(([k, t, u, d]) => {
    const cur = k ? k === c : home;
    return `<a href="${u}"${k ? ` data-rol3="${k}"` : ''}${cur ? ' class="on14" aria-current="page"' : ''}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg><span>${t}</span></a>`;
  }).join('');
  document.body.classList.toggle('nobb14', /^#\/(live|pult|ustoz\/efir)/.test(location.hash));
}; // o'yin va efirda ekran to'liq o'yinga qoladi (o'yin oynasi .o3play o'zi panel ustida)
window.addEventListener('hashchange', bbPaint14);
bbPaint14();

/* ----- ustoz bo'lmaganga Studiya: bo'sh holat + taklif (19.11, egasi 12-poll 8: soxta namuna o'rniga) ----- */
const dmBtn14 = () =>
  guest
    ? '<button class="bn3 bp3" data-login>Kirish</button>'
    : ME.premium
      ? '<button class="bn3 bp3" data-up14>Sinf ochish</button>'
      : '<a class="bn3 bp3" href="#/ustoz/ariza">Sinf ochish</a><a class="bn3 bg3" href="#/narx">Premium</a>';
const _usK = V.ustoz;
V.ustoz = a => {
  const k = a?.[1],
    ld = '<div class="stu"><p class="stu-mu">Yuklanmoqda…</p></div>';
  if (k === 'ariza' || (k === 'sinf' && a[2]) || (guest && !k)) return _usK(a); // ariza blankasi va sinfga qo'shilish havolasi — eski qatlamlar
  if (!guest && !US7) {
    us7Load();
    return ld;
  }
  if (!guest && isUst8()) return _usK(a);
  return `<div class="stu bo14"><p class="sub2">Seminar o‘tkazing, sinf oching, o‘yin va nazorat yarating, jurnal yuriting. ${guest ? 'Avval saytga kiring.' : ME.premium ? 'Sizda Premium bor — sinf bir bosishda ochiladi.' : 'Ustoz arizasi bepul ko‘rib chiqiladi; Premium bilan sinf darhol ochiladi.'}</p><div class="gl14">${dmBtn14()}</div></div>`;
};
document.addEventListener('click', e => {
  if (!e.target.closest('[data-up14]')) return;
  api({ a: 'web.ust.prem', token: SES }).then(r => {
    if (!r.ok) {
      toast(
        r.err === 'prem' ? 'Premium topilmadi. Narxlar bo‘limidan oling.' : 'Ochib bo‘lmadi. Qayta urinib ko‘ring.',
      );
      return;
    }
    closeAll();
    US7 = null;
    us7Load(1);
    toast('Studiya ochildi');
  });
});
