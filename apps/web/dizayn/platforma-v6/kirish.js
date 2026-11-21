/* ---------- 14.11 (8-poll): eski foydalanuvchi qayta ro'yxatdan o'tmaydi.
   1) Google bilan ochilgan yangi veb-hisobga bir marta: «Telegramda hisobingiz bormi?» — botda tasdiqlasa, Google o'sha profilga ulanadi (web.google.link).
   2) Ism to'liq bo'lmasa (bitta so'z, raqam, nik) — Bosh va Profilda yumshoq lenta; saqlash — Profildagi bilan bir xil amal (fio10 → me.rename). ---------- */
// Google ID tokeni ulash tugaguncha (≤10 daq) sessionStorage'da: telefonda Telegramga o'tib qaytganda sahifa qayta yuklanishi mumkin
const glGet = () => {
  try {
    const [t, c] = (sessionStorage.getItem('dy_gl') || '').split('|');
    return c && Date.now() - t < 6e5 ? c : null;
  } catch {
    return null;
  }
};
const glSet = c => {
  try {
    c ? sessionStorage.setItem('dy_gl', `${Date.now()}|${c}`) : sessionStorage.removeItem('dy_gl');
  } catch {
    /* yopiq */
  }
};
const ggAsk3 = () => {
  if (!glGet() || !SES || sget('dy_ggq')) return;
  mdl(
    '<h3>Telegramda hisobingiz bormi?</h3><p class="sub2">DOYSE botida yoki A+ Huquqda o‘qigan bo‘lsangiz, natija, seriya va coin o‘sha hisobda saqlangan. Botda bir marta tasdiqlang — Google shu profilga ulanadi va keyingi safar to‘g‘ri o‘sha yerga kirasiz.</p><div class="gl14"><button class="pill" data-gl3="1">Ha, hisobimni ulash</button><button class="ghost9" data-gl3="0">Yo‘q, yangi boshlayman</button></div>',
  );
};
let GLW = 0; // 1 — Telegram tasdig'i kutilmoqda: yangi sessiya kelganda (boot) Google shu profilga ulanadi
document.addEventListener('click', e => {
  const b = e.target.closest('[data-gl3]');
  if (!b) return;
  sset('dy_ggq', '1');
  if (b.dataset.gl3 === '1') {
    GLW = 1;
    try {
      sessionStorage.setItem('dy_glw', '1');
    } catch {
      /* yopiq */
    }
    fLogin();
    document.querySelector('#mdl .alt3')?.remove();
  } else {
    glSet(null);
    closeAll();
  }
});
const _bootK = boot;
boot = function (f) {
  let w = GLW;
  try {
    w = w || sessionStorage.getItem('dy_glw');
  } catch {
    /* yopiq */
  }
  const c = w && glGet();
  if (c && (SES || sget('dy_web')))
    api({ a: 'web.google.link', token: SES || sget('dy_web'), cred: c }).then(x => {
      if (x?.err === 'tg') return; // hali veb-sessiya — Telegram tasdig'i kutilmoqda
      GLW = 0;
      glSet(null);
      try {
        sessionStorage.removeItem('dy_glw');
      } catch {
        /* yopiq */
      }
      toast(
        x?.ok
          ? 'Google hisobingiz Telegram profilingizga ulandi'
          : 'Telegram bilan kirdingiz. Google’ni Profil bo‘limida ulashingiz mumkin.',
      );
    });
  return _bootK(f);
};

const fioBad14 = n => !/^\p{L}[\p{L}'’‘ʻʼ`-]+(\s+\p{L}[\p{L}'’‘ʻʼ`-]+)+$/u.test(String(n || '').trim());
const fioBar14 = pf =>
  guest || !SES || ME.staff || ME.fio || (!pf && !fioBad14(ME.name))
    ? ''
    : `<section class="gi9 gs8 fio14" data-fio14><p><b>Ism-familiyangizni to‘liq yozing.</b> Reyting, jurnal va sertifikatda shu ism ko‘rinadi.</p><span><input maxlength="60" autocomplete="name" placeholder="Masalan: Aliyev Vali" aria-label="Ism-familiya" value="${pf && !fioBad14(ME.name) ? esc(ME.name) : ''}"><button class="pill" data-fio14s>Saqlash</button></span></section>`;

const _pfK = V.profil;
V.profil = a => fioBar14(1) + _pfK(a); // 20.11 (24-poll 18): profilda ism tasdiqlanmaguncha chiqadi
const fioSend14 = () => {
  const i = document.querySelector('[data-fio14] input'),
    n = i?.value.trim();
  if (!i) return;
  if (fioBad14(n)) {
    toast('Ism va familiyani to‘liq yozing — masalan: Aliyev Vali');
    i.focus();
    return;
  }
  fio10(n);
};
document.addEventListener('click', e => {
  if (e.target.closest('[data-fio14s]')) fioSend14();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.closest('[data-fio14]')) fioSend14();
});
