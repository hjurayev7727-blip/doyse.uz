/* ---------- 10.11 (28-poll 23–24, 4-poll): onboarding (#/boshlash, 3 qadam, serverga — web.ob.set), kirish oynasida Google/email «tez orada»,
   Avtopilot'da imtihongacha qolgan kun. ME.ob: undefined — hali yuklanmagan, null — to'ldirilmagan. ---------- */
const OB = { s: 0, d: {} };
const OBB = [
  ['abt', 'Abituriyent', 'Huquqshunoslik milliy sertifikatiga tayyorlanyapman', I3.ap],
  ['tal', 'Talaba', 'Huquq fakultetida o‘qiyman', I3.case],
  ['ust', 'Ustoz', 'Darsda foydalanaman', I3.sem],
  ['eks', 'Ekspert', 'Yangi huquq sohalarini o‘rganaman', I3.kurs],
];
const OBM = {
  abt: [
    ['sert', 'Milliy sertifikat'],
    ['otm', 'OTMga kirish'],
  ],
  tal: [
    ['imt', 'Oraliq va yakuniy imtihon'],
    ['bilim', 'Bilimni mustahkamlash'],
  ],
  ust: [
    ['dars', 'Darsni interaktiv o‘tish'],
    ['bilim', 'Metodikani boyitish'],
  ],
  eks: [
    ['soha', 'Yangi soha'],
    ['ish', 'Ishga tayyorlanish'],
  ],
};
function obStep() {
  const d = OB.d;
  if (OB.s === 0)
    return `<h2>Siz kimsiz?</h2><div class="ob3c">${OBB.map(([v, n, s, i]) => `<button data-obb="${v}" aria-pressed="${d.b === v}"><span>${ic2(i, 22)}</span><b>${n}</b><small>${s}</small></button>`).join('')}</div>`;
  if (OB.s === 1)
    return (
      `<h2>${{ abt: 'Qaysi OTMga kirmoqchisiz?', tal: 'Qayerda o‘qiysiz?', ust: 'Qayerda dars berasiz?', eks: 'Qayerda ishlaysiz?' }[d.b] || 'OTM'}</h2><label class="yf3"><b>OTM</b><small>Ixtiyoriy — ${d.b === 'eks' ? 'tashkilot' : 'masalan: TDYU'}</small><input data-obo maxlength="80" value="${esc(d.otm || '')}" autocomplete="organization"></label>` +
      `${d.b === 'tal' ? `<h3 class="sl3">Kurs</h3><div class="fch3">${[1, 2, 3, 4].map(k => `<button data-obk="${k}" aria-pressed="${d.kurs === k}">${k}-kurs</button>`).join('')}</div>` : ''}`
    );
  return (
    `<h2>Maqsadingiz</h2><div class="fch3">${(OBM[d.b] || OBM.tal).map(([v, n]) => `<button data-obm="${v}" aria-pressed="${d.m === v}">${n}</button>`).join('')}</div>` +
    `<label class="yf3"><b>Imtihon sanasi</b><small>Ixtiyoriy — Avtopilot kunlarni sanaydi</small><input type="date" data-obs value="${esc(d.sana || '')}"></label>`
  );
}
function obPage() {
  const ok = [!!OB.d.b, true, !!OB.d.m][OB.s];
  return (
    `<div class="v3 kz3 ob3"><div class="op3">${[0, 1, 2].map(i => `<i class="${i <= OB.s ? 'on' : ''}"></i>`).join('')}</div><span class="k3">${OB.s + 1} / 3 qadam</span>${obStep()}` +
    `<div class="ct3">${OB.s ? '<button class="bn3 bg3" data-obg="-1">‹ Orqaga</button>' : ''}<button class="bn3 bp3" data-obg="1"${ok ? '' : ' disabled'}>${OB.s < 2 ? 'Davom etish' : 'Tayyor'}${ic2(I3.go, 16)}</button></div>` +
    `<p class="nt3"><button class="lk3b" data-obx>Keyinroq to‘ldiraman</button> · Javoblar profilingizga saqlanadi: Telegram ilovasi va saytda bir xil.</p></div>`
  );
}
V.boshlash = () => {
  if (ME.ob && !OB.d.b) OB.d = { ...ME.ob };
  return obPage();
}; // 14.11 (3-poll): mehmon ham ko'radi; saqlash — kirish oynasi (obSave)
function obSave() {
  if (guest || !SES) {
    login(true);
    return;
  }
  api({ a: 'web.ob.set', token: SES, ob: OB.d }).then(r => {
    if (r.ok) {
      ME.ob = r.ob;
      if (location.hash === '#/' || !location.hash) route();
      else location.hash = '#/';
    } else toast?.('Saqlab bo‘lmadi. Qayta urinib ko‘ring.');
  });
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-obb],[data-obk],[data-obm],[data-obg],[data-obx]');
  if (!t) return;
  const d = t.dataset;
  if (d.obb) {
    OB.d.b = d.obb;
    OB.d.m = '';
    OB.s = 1;
    rolSet(d.obb);
  } else if (d.obk) OB.d.kurs = +d.obk;
  else if (d.obm) OB.d.m = d.obm;
  else if (t.hasAttribute('data-obx')) {
    try {
      sessionStorage.setItem('dy_obskip', 1);
    } catch {
      /* yopiq */
    }
    if (location.hash === '#/') route();
    else location.hash = '#/';
    return;
  } else if (d.obg) {
    if (+d.obg > 0 && OB.s === 2) {
      obSave();
      return;
    }
    OB.s = Math.max(0, Math.min(2, OB.s + +d.obg));
  }
  route();
});
document.addEventListener('input', e => {
  if (e.target.hasAttribute?.('data-obo')) OB.d.otm = e.target.value;
  if (e.target.hasAttribute?.('data-obs')) OB.d.sana = e.target.value;
});
/* birinchi kirishda bosh sahifa o'rniga onboarding (bir sessiyada bir marta «Keyinroq» bilan o'tkazib yuboriladi) */
// 12.11 28-poll: kirishdagi «Siz kimsiz?» savoli kerak emas — bosh sahifa darhol ochiladi (rol — tepadagi tanlagichda)

/* Avtopilot: imtihon sanasi bo'lsa — qolgan kunlar */

/* kirish oynasi: Telegram asosiy; Google va email kod — kalitlar ulangach (4-poll) */
// 14.11 (24-poll 4/23): Google bilan kirish — Client ID serverda bo'lsa tugma chiqadi; aks holda Google qatori umuman ko'rinmaydi
let GGID3 = null;
const ggDone3 = x => {
  if (!x?.token) {
    const e = document.getElementById('ggs3');
    if (e) e.textContent = 'Google bilan kirib bo‘lmadi. Qayta urinib ko‘ring.';
    return;
  }
  SES = x.token;
  sset('dy_web', x.token);
  closeAll();
  boot(true);
  if (x.web) setTimeout(ggAsk3, 700);
  else glSet(null);
};
const ggBtn3 = () => {
  const box = document.getElementById('ggb3');
  if (!box || !window.google?.accounts?.id) return;
  google.accounts.id.initialize({
    client_id: GGID3,
    callback: r => {
      glSet(r.credential);
      api({ a: 'web.login.google', cred: r.credential }).then(ggDone3);
    },
  });
  google.accounts.id.renderButton(box, {
    theme: 'outline',
    size: 'large',
    shape: 'pill',
    text: 'signin_with',
    locale: 'uz',
    width: Math.min(400, box.clientWidth || 320),
  });
};
const ggLoad3 = () => {
  if (window.google?.accounts?.id) return ggBtn3();
  if (document.getElementById('ggjs3')) return;
  const s = document.createElement('script');
  s.id = 'ggjs3';
  s.src = 'https://accounts.google.com/gsi/client';
  s.async = 1;
  s.onload = ggBtn3;
  document.head.appendChild(s);
};
const _fl4 = fLogin;
fLogin = () => {
  _fl4();
  const n = document.querySelector('#mdl .note');
  const put = () => {
    if (!GGID3 || document.querySelector('.alt3') || !document.querySelector('#mdl.on .note')) return;
    n.insertAdjacentHTML(
      'beforebegin',
      '<div class="alt3"><span>yoki</span><div class="gg3w"><span class="gg3v" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17z"/><path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2 1.4-4.7 2.2-8.5 2.2-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>Google bilan kirish</span><div id="ggb3"></div></div><p class="sub2" id="ggs3" aria-live="polite"></p></div>',
    );
    ggLoad3();
  };
  if (GGID3 === null)
    api({ a: 'web.google.cfg' })
      .then(r => {
        GGID3 = r?.id || '';
        put();
      })
      .catch(() => {
        GGID3 = '';
      });
  else put();
};
