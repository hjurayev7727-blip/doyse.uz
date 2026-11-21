/* ---------- 10.11 (28-poll): Studicata klon UI — 1-namuna. Mega-menyu, mehmon bosh sahifasi (13 blok), kazus o'quvchi (3 chuqurlik + Cold Call), narxlar.
   Logika DOYSE'niki: caseHtml/CQ (v10), joinBox/fanTopics (v18), games19 (v19), fans2/foot2/dash2 (bosh2), XD (doysecha). ---------- */
const I3 = {
  ...I2,
  vid: '<rect x="3" y="5" width="14" height="14" rx="2"/><path d="m17 10 4-2v8l-4-2"/>',
  doc: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>',
  case: '<path d="M4 7h16v12H4z"/><path d="M9 7V5h6v2M4 12h16"/>',
  tm: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  dn: '<path d="m6 9 6 6 6-6"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  srch: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
};
// 16.11 (egasi qarori 2a): ikonka o'rnidagi emoji → chiziqli SVG (I3). Serverdan kelgan emoji (ld.kd[k].ic, sr.e, n.ic) ham shu xarita orqali; matn ichidagi emoji qoladi.
Object.assign(I3, {
  fire: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/>',
  cup: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8l-1-4H9z"/>',
  goal: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9l-5.4 2.9 1.1-6.1L3.2 9.4l6.1-.8z"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M12 7v10M9 9.5h4.5a2 2 0 0 1 0 4H9"/>',
});
const EMI3 = [
  [/🔥/u, 'fire'],
  [/[🏆🥇🏅]/u, 'cup'],
  [/🎯/u, 'goal'],
  [/[🕵🔍🔎🔬🩺]/u, 'case'],
  [/[🧠⚡🚀☄🌪]/u, 'bolt'],
  [/[🤝👥👫]/u, 'fan'],
  [/[🧩🎮🃏⚔🔗🗂🗃]/u, 'mq'],
  [/[⏱⏳⏰🕐]/u, 'tm'],
  [/[🎬📺🎥]/u, 'vid'],
  [/[✅]/u, 'ok'],
  [/[🔒🔓]/u, 'lock'],
  [/[🔑🎁🛒💎]/u, 'key'],
  [/🎓/u, 'kurs'],
  [/[📂📁]/u, 'folder'],
  [/[⭐🌟]/u, 'star'],
  [/🔔/u, 'bell'],
  [/🪙/u, 'coin'],
  [/👁/u, 'eye'],
];
const emi = (e, s = 20) => ic2(I3[EMI3.find(([r]) => r.test(e || ''))?.[1] || 'doc'], s); // qolgan (⚖️📜📋📝📰…) — hujjat

const prem3 = () => !guest && !!(ME.premium || ME.prem);

/* ---------- 1. MEGA-MENYU = ROL TANLAGICH (24-poll): Abituriyent · Talaba · Ustoz · Ekspert + Narxlar. Guruh bosilsa rol faollashadi va eslab qolinadi ---------- */
const MM3 = [
  [
    'abt',
    'Abituriyent',
    'Huquqshunoslik milliy sertifikati — universitetga kirish',
    [
      ['#/aplus', 'A+ dasturi', 'Variantlar, Blits, kunlik test va tahlil', I3.ap],
      ['#/aplus/dars', 'A+ darslar va guruh', 'Darslar jadvali, uy vazifasi', I3.sem],
      ['#/imtihon', 'Fan imtihoni', 'Taymer, baho va xatolar tahlili', I3.tm],
    ],
  ],
  [
    'tal',
    'Talaba',
    'Bazaviy fanlar va mashqlar',
    [
      ['#/fanlar', 'Fanlar', 'Mavzular: mashq, video, konspekt, kazus', I3.fan],
      ['#/kashf', 'Mashq', NTUR + ' tur, duel, reyting', I3.mq],
      ['#/kazus', 'Kazuslar', 'Fakt → masala → yechim → qoida', I3.case],
      ['#/video', 'Video ma’ruzalar', 'Ma’ruza xaritasi bilan', I3.vid],
      ['#/dars', 'Seminar va vazifa', 'Ustoz kodi bilan jonli dars', I3.key],
      ['#/ustozlar', 'Ustozlar', 'Ochiq sinflarga havola bilan qo‘shiling', I3.key],
      ['#/creator', 'O‘yin yaratish', 'Konstruktor, sinfdoshlarga ulashish', I3.bolt],
    ],
  ],
  [
    'ust',
    'Ustoz',
    'Darsda foydalanish uchun — bepul',
    [
      ['#/dars', 'Seminar ochish', 'Doska, pult, jonli natija', I3.sem],
      ['#/sinf', 'Sinflar va jurnal', 'Guruhlar, vazifa, davomat', I3.doc],
      ['#/kashf', 'Mashq', 'Darsga tanlash uchun katalog', I3.mq],
      ['#/creator', 'O‘yin yaratish', NTUR + ' shablon, AI bilan', I3.bolt],
      ['#/metodika', 'Metodikalar', 'Interaktiv metodlar va dars ishlanmalari', I3.kurs],
    ],
  ],
  [
    'eks',
    'Ekspert',
    'Yangi huquq sohalari — Akademiya',
    [
      ['#/kurs', 'Akademiya kurslari', 'Video, konspekt, test, sertifikat', I3.kurs],
      ['#/kurs/ai-yurist', 'Yurist uchun sun’iy intellekt', 'AI va uni huquqiy tartibga solish', I3.bolt],
      ['#/kurs/it-yurist', 'IT yurist', 'Shaxsga doir ma’lumotlar himoyasi', I3.key],
      ['#/kurs/shartnoma', 'Shartnoma huquqi', 'Shartnoma tuzish amaliyoti', I3.doc],
      ['#/kurs/kelajak-yuristi', 'Kelajak yuristi', 'Bepul kirish kursi', I3.go],
    ],
  ],
];
const ROL3 = MM3.map(x => x[0]);
const rolGet = () => {
  let r = '';
  try {
    r = localStorage.getItem('dy_rol') || '';
  } catch {
    /* yopiq */
  }
  if (ROL3.includes(r)) return r;
  if (ME.ob?.b && ROL3.includes(ME.ob.b)) return ME.ob.b;
  return ME.staff ? 'ust' : 'tal';
};
function rolSet(r) {
  if (!ROL3.includes(r)) return;
  try {
    localStorage.setItem('dy_rol', r);
  } catch {
    /* yopiq */
  }
  for (const g of document.querySelectorAll('.mg3')) g.classList.toggle('rl', g.dataset.mg3 === r);
}
function mega3() {
  const cur = rolGet();
  return (
    MM3.map(
      ([k, n, d, L]) =>
        `<div class="mg3${k === cur ? ' rl' : ''}" data-mg3="${k}"><button class="mb3" aria-expanded="false" aria-controls="mp3-${k}">${n}${ic2(I3.dn, 14)}</button>` +
        `<div class="mp3" id="mp3-${k}" role="menu"><p class="mh3">${d}</p>${L.map(([u, t, s, i, soon]) => `<a ${soon ? 'aria-disabled="true"' : `href="${u}"`} class="mi3${soon ? ' soon' : ''}" role="menuitem"><span>${ic2(i, 20)}</span><b>${t}${soon ? '<em>Tayyorlanmoqda</em>' : ''}</b><small>${s}</small></a>`).join('')}</div></div>`,
    ).join('') + `<a class="mb3 nx3" href="#/narx">Narxlar</a>`
  );
}
const _sh3 = shell;
shell = () => {
  _sh3();
  const n = document.querySelector('header.tb .nav8');
  if (!n || n.dataset.st3) return;
  n.dataset.st3 = 1;
  n.classList.add('nv3');
  n.innerHTML = mega3();
};
function mgClose(x) {
  for (const g of document.querySelectorAll('.mg3.op'))
    if (g !== x) {
      g.classList.remove('op');
      g.querySelector('.mb3').setAttribute('aria-expanded', 'false');
    }
}
document.addEventListener('click', e => {
  const b = e.target.closest('.mg3 .mb3');
  if (b) {
    const g = b.parentNode,
      o = !g.classList.contains('op');
    mgClose(g);
    g.classList.toggle('op', o);
    b.setAttribute('aria-expanded', String(o));
    rolSet(g.dataset.mg3);
    return;
  }
  if (!e.target.closest('.mp3') || e.target.closest('a[href]')) mgClose();
});
addEventListener('keydown', e => {
  if (e.key === 'Escape') mgClose();
});
addEventListener('hashchange', () => mgClose());
document.addEventListener('click', e => {
  const t = e.target.closest('[data-rol3],[data-mmr]');
  if (!t) return;
  rolSet(t.dataset.rol3 || t.dataset.mmr);
  if (t.dataset.mmr) mmFill();
});
/* mobil menyu (v9 mmFill): o'sha 4 rol guruhi, «Tez kunda» bandlarisiz; tanlangan rol birinchi */
mmFill = () => {
  const m = $('mm9');
  if (!m) return;
  const r = rolGet();
  m.innerHTML =
    `<nav class="mm3">${[...MM3]
      .sort((x, y) => (y[0] === r) - (x[0] === r))
      .map(
        ([k, n, , L]) =>
          `<b data-mmr="${k}"${k === r ? ' class="rl"' : ''}>${n}</b>${L.filter(x => !x[4])
            .map(([u, t]) => `<a href="${u}">${t}</a>`)
            .join('')}`,
      )
      .join('')}<a href="#/narx">Narxlar</a></nav>` +
    `<div class="mm9f">${guest ? '<button class="pill" data-login>Kirish</button>' : `<a class="pill" href="#/profil">${esc((ME.name || 'Profil').split(' ')[0])}</a>`}</div>`;
};

/* ---------- 2. MEHMON BOSH SAHIFASI — Studicata tartibi (13 blok) ---------- */
const sh3 = (k, h) => `<div class="hd3 rv2"><span class="k3">${k}</span><h2>${h}</h2></div>`; // 11.11: sarlavha tagidagi tushuntiruvchi qator olib tashlandi (3-argument e'tiborsiz)
const bt3 = (u, t, c = 'p', at = '') =>
  `<a class="bn3 ${c === 'p' ? 'bp3' : 'bg3 lg-b'}" href="${u}"${at}>${t}${c === 'p' ? ic2(I3.go, 16) : ''}</a>`; // at — qo'shimcha atribut (masalan ' data-pmpr')
function promo3() {
  return `<a class="pm3" href="#/aplus"><b>A+</b><span>Milliy sertifikat mavsumi: guruhlarga qabul ochiq</span>${ic2(I3.go, 15)}</a>`;
}
function steps3() {
  const dz = TP.filter(t => OPENF.indexOf(t.fan) >= 0),
    mq = dz.reduce((a, t) => a + t.games.length, 0);
  const S = [
    [
      '01',
      'Kazusni o‘qing',
      '1 daqiqalik qisqacha, to‘liq tahlil yoki chuqur o‘qish — o‘zingiz tanlaysiz.',
      `${dz.length} mavzu`,
    ],
    ['02', 'Mashq qiling', '11 xil mashq, duel va seminar. Har xatoda modda ko‘rsatiladi.', `${mq} mashq`],
    ['03', 'Imtihonga kiring', 'Sertifikat formatidagi simulyatsiya va A+ guruhlari.', 'A+ tayyorlov'],
  ];
  return `<section class="sc3">${sh3('Butun yo‘l uchun', 'Uch qadam — bitta tizim')}<div class="st3g">${S.map(([n, h, p, s]) => `<div class="sx3 rv2"><i>${n}</i><h3>${h}</h3><p>${p}</p><small>${s}</small></div>`).join('')}</div></section>`;
}
function path3() {
  const P = [
    ['abt', 'Abituriyent', 'Huquqshunoslik milliy sertifikati: A+ dasturi to‘liq', '#/aplus'],
    ['tal', 'Talaba', 'Bazaviy fanlar, mashqlar, seminar va imtihonga tayyorgarlik', '#/fanlar'],
    ['ust', 'Ustoz', 'Seminar, o‘yin yaratish, metodikalar — bepul', '#/dars'],
    ['eks', 'Ekspert', 'Akademiya: AI, IT, shartnoma va boshqa yangi sohalar', '#/kurs'],
  ];
  return `<section class="sc3">${sh3('Siz kimsiz?', 'To‘rt yo‘l — bitta profil', 'Rolni tepadagi menyuda istalgan vaqtda almashtirasiz; hamma bo‘lim ochiq.')}<ol class="pt3 pt4">${P.map(([r, h, p, u], i) => `<li class="rv2"><a href="${u}" data-rol3="${r}"><i>${i + 1}</i><b>${h}</b><small>${p}</small></a></li>`).join('')}</ol></section>`;
}
function free3() {
  return `<section class="sc3 fr3"><div class="fx3 rv2">${sh3('Bepul boshlang', 'Bir kazus — hoziroq', 'Ro‘yxatsiz javob bering. Xato qilsangiz, Doysecha ishora beradi.')}<ul class="ck3"><li>${ic2(I3.ok, 15)}Kazuslarning 1 daqiqalik versiyasi</li><li>${ic2(I3.ok, 15)}Har videoning boshi</li><li>${ic2(I3.ok, 15)}Mashqlarning bir qismi va duel</li></ul>${bt3('#/kazus', 'Namuna kazus', 'g')}</div><div class="rv2">${caseHtml()}</div></section>`;
}
const FT3 = [
  ['Kazuslar', I3.case, 'Fakt, masala, yechim, qoida — 3 chuqurlikda. Har kazusga 3 ta seminar savoli.', '#/kazus'],
  ['Video ma’ruzalar', I3.vid, 'Ma’ruza xaritasi bilan: kerakli bobga 1 bosishda.', '#/video'],
  ['Konspektlar', I3.doc, 'Har mavzu: qoida, misol va «imtihonda qanday so‘raladi».', '#/konspekt'],
  ['Mashqlar', I3.mq, NTUR + ' tur, mavzularni aralashtirish, xato tahlili.', '#/kashf'],
  ['Fan imtihoni', I3.tm, 'Taymer, javoblar oxirida, mavzular bo‘yicha natija.', '#/imtihon'],
  ['Avtopilot', I3.bolt, 'Tizim zaif mavzuingizni topib, bugungi mashqni beradi.', '#/daraja'],
  ['Jonli seminar', I3.sem, 'Ustoz kodi bilan qo‘shiling, jamoa bo‘lib yeching.', '#/dars'],
  ['A+ sertifikat', I3.ap, 'Guruh, darslar jadvali, haftalik sinovlar.', '#/aplus'],
];
function feat3() {
  return `<section class="sc3">${sh3('To‘liq o‘quv tizimi', 'Hammasi bir joyda')}<div class="fg3">${FT3.map(([h, i, p, u]) => `<${u ? `a href="${u}"` : 'div'} class="fe3 rv2${u ? '' : ' soon'}"><span>${ic2(i, 22)}</span><b>${h}${u ? '' : '<em>Tayyorlanmoqda</em>'}</b><p>${p}</p></${u ? 'a' : 'div'}>`).join('')}</div></section>`;
}
const MINI_PREM = 'https://t.me/doyse_uz_bot/app?startapp=prem'; // 4-poll: to'lov — Mini App'dagi mavjud oqim
// yillikda tejam foizi — oylik ×12 ga nisbatan (server narxlaridan)
const SAVE3 = () => (STATS.p?.m && STATS.p?.y ? Math.round((1 - STATS.p.y / (STATS.p.m * 12)) * 100) : 0);
const PREMY3 = () =>
  STATS.p?.y ? `yoki ${fmt2(STATS.p.y)} so‘m/yil${SAVE3() > 0 ? ` — ${SAVE3()}% tejaysiz` : ''}` : '';
// VIP narxi qo'lda yozilmaydi: ustoz sahifasi (web.ust.me vipn) yoki ochiq statistika (STATS.p.v); bo'lmasa 0 — narx va tugma ko'rsatilmaydi
const VIPN3 = () => US7?.vipn?.narx || STATS.p?.v || 0;
// 16.11 «Bugungi narx»: chizilgan odatiy narx ham serverdan (pubStats p.mw / p.vw); yo'q yoki 0 bo'lsa chizilgan narx, foiz va muhr ko'rsatilmaydi
const PREMW3 = () => STATS.p?.mw || 0;
const VIPW3 = () => US7?.vipn?.was || STATS.p?.vw || 0;
const OFF3 = (n, w) => (n > 0 && w > n ? Math.round((1 - n / w) * 100) : 0);
// oynalar uchun: «<s>100 000 so‘m</s> 19 990 so‘m»
const NARX3 = (n, w) =>
  `${OFF3(n, w) ? `<s class="ow16" title="Odatiy narx">${fmt2(w)} so‘m</s> ` : ''}<b>${fmt2(n)} so‘m</b>`;
const price3 = () => ''; // narxlar bo'limi — st10.js (3 daraja)
function cta3() {
  return `<section class="sc3"><div class="cb3 rv2"><div><h2>Bugungi kazus tayyor</h2><p>5 daqiqa: bir holat, bitta qaror, bitta modda. Ro‘yxat Telegram bilan 1 bosishda.</p></div>${bt3('#/', 'Bepul boshlash', 'p', ' data-login')}<span class="cd3" aria-hidden="true">${XD('golib', 120, null, 1)}</span></div></section>`;
}

V.narx = () => {
  setTimeout(fx2, 0);
  return `<div class="v2 v3 pg3">${price3()}${foot2()}</div>`;
};

/* ---------- 3. KAZUS O'QUVCHI: 1 daqiqa · Oddiy · Chuqur + Cold Call. Matnlar oldindan tayyorlangan (28-poll, 11-savol). ---------- */
const KZ3 = {
  zm: {
    fan: 'jh',
    t: 'm09',
    fanN: 'Jinoyat huquqi',
    mavzu: 'Zaruriy mudofaa',
    title: 'Ombordagi tungi tajovuz',
    cite: 'O‘quv kazusi · JK 37, 107-moddalar',
    min: 6,
    snap: [
      ['Fakt', 'Qorovul J.E. tunda omborda R.X. ning temir quvur bilan hujumiga uchradi va ikki marta zarba berdi.'],
      ['Masala', 'Har bir zarba zaruriy mudofaami yoki uning chegarasidan chetga chiqishmi?'],
      ['Yechim', '1-zarba — zaruriy mudofaa, jinoyat emas. 2-zarba — chegaradan chetga chiqish, JK 107-modda.'],
      [
        'Qoida',
        'Mudofaa tajovuz xususiyati va xavfliligiga butunlay muvofiq kelmasa — chegaradan chetga chiqish (JK 37-m. 2-q.).',
      ],
    ],
    sec: [
      {
        h: 'Faktlar',
        t: '02:31:10 da ishdan bo‘shatilgan sobiq xodim R.X. omborga kirib, navbatchi qorovul J.E. ning boshiga temir quvur bilan urishga urindi. 02:31:18 da J.E. qo‘lidagi fonar bilan R.X. ning qo‘liga urdi, quvur yerga tushdi. R.X. yiqilib, yerdagi quvurga qo‘l cho‘zdi. Shu payt J.E. og‘ir temir kalit bilan uning boshiga urdi. Ekspertiza: badanga og‘ir shikast.',
        s: 'Bir kishi qorovulga temir bilan hujum qildi. Qorovul avval qo‘liga urib qurolni tushirdi, keyin yiqilgan hujumchining boshiga og‘ir kalit bilan urdi.',
        q: 'Hujum → qurolni urib tushirish → yiqilgan hujumchiga og‘ir zarba.',
        d: 'Vaqt belgilari muhim: 8 soniya ichida tajovuz boshlangan va hali tugamagan. R.X. qurolini qayta olishga urinyapti — demak, xavf saqlanib turibdi. Biroq ikkinchi zarba vositasi (og‘ir kalit) va nishoni (bosh) birinchi zarbadan keskin farq qiladi.',
      },
      {
        h: 'Masala',
        t: 'J.E. ning har bir zarbasi alohida baholanadi: u zaruriy mudofaa holatida harakat qildimi va mudofaa chegarasidan chiqmadimi?',
        s: 'Qorovul o‘zini himoya qildimi yoki ortiqcha ketdimi — har zarbani alohida tekshiramiz.',
        q: 'Har zarba: mudofaami yoki chegaradan chiqishmi?',
        d: 'Tekshirish tartibi: 1) tajovuz qonunga xilofmi; 2) u davom etyaptimi; 3) zarar tajovuzchining o‘ziga yetkazildimi; 4) himoya vositasi tajovuzga mutanosibmi.',
      },
      {
        h: 'Tahlil',
        t: '1-zarba davom etayotgan qonunga xilof tajovuzga qarshi va tajovuzchining o‘ziga berilgan, vosita mutanosib — JK 37-m. 1-q. bo‘yicha zaruriy mudofaa. J.E. qochib keta olgani ahamiyatsiz: 37-m. 3-q. ga ko‘ra mudofaa huquqi qochish imkoniyati bor-yo‘qligidan qat’i nazar mavjud. 2-zarba paytida tajovuz hali tugamagan (R.X. quvurga cho‘zilgan), lekin qurolsiz, yiqilgan odamning boshiga og‘ir kalit bilan urish tajovuz xavfliligiga butunlay muvofiq emas.',
        s: 'Birinchi zarba — to‘g‘ri himoya. Ikkinchisida xavf hali bor edi, ammo yiqilgan odamning boshiga og‘ir kalit bilan urish — haddan oshish.',
        q: '1-zarba qonuniy; 2-zarba nomutanosib.',
        d: '«Qochish majburiyati» O‘zbekiston JK da yo‘q — bu talabalarning eng ko‘p xatosi. Ikkinchi zarbada asosiy savol tajovuz tugaganmi emas, vosita mutanosibmi: tajovuz davom etayotgan bo‘lsa — chegaradan chetga chiqish; tugagan bo‘lsa — mudofaa holati umuman yo‘q, javobgarlik umumiy asoslarda.',
      },
      {
        h: 'Xulosa',
        t: '1-zarba bo‘yicha J.E. jinoiy javobgar emas. 2-zarba — zaruriy mudofaa chegarasidan chetga chiqib qasddan badanga og‘ir shikast yetkazish (JK 107-m.). Bu umumiy 104-moddadan ancha yengil imtiyozli tarkib.',
        s: 'Birinchi zarba uchun jazo yo‘q. Ikkinchisi uchun — yengil, maxsus modda: 107.',
        q: '1-zarba — jinoyat emas; 2-zarba — JK 107-m.',
        d: 'Malakada tuzoq: JK 55-m. dagi «zaruriy mudofaa chegarasidan chetga chiqish» yengillashtiruvchi holati 107-moddada qayta hisobga olinmaydi — u tarkibning zaruriy belgisi.',
      },
    ],
    deep: [
      [
        'Video bayonnomasi',
        'Kamera №2, ombor kirish yo‘lagi. 02:31:10 — R.X. quvurni ko‘tarib J.E. tomon yuguradi, boshga qaratib zarba beradi, J.E. chetlanadi. 02:31:18 — J.E. fonar bilan R.X. ning bilagiga uradi, quvur yerga tushadi. 02:31:21 — R.X. yiqiladi, o‘ng qo‘lini quvur tomon cho‘zadi. 02:31:23 — J.E. stol ustidagi temir kalitni olib, R.X. ning boshiga bir marta uradi. 02:31:40 — J.E. telefon orqali qo‘ng‘iroq qiladi.',
      ],
      [
        'J.E. ko‘rsatmasi',
        'U meni o‘ldirmoqchi edi. Quvurni yana olsa, ikkinchi marta chetlana olmasdim. Kalit qo‘limga tushdi, o‘ylashga vaqt yo‘q edi. Darhol tez yordam va militsiyani chaqirdim.',
      ],
      [
        'R.X. ko‘rsatmasi',
        'Faqat qo‘rqitmoqchi edim, urish niyatim yo‘q edi. Yiqilganimdan keyin turmoqchi bo‘ldim, quvurni olmoqchi emasdim.',
      ],
      [
        'Ekspertiza xulosasi',
        'R.X. da bosh suyagining yopiq sinishi — hayot uchun xavfli, badanga og‘ir shikast. Bilakdagi lat yeyish — yengil shikast, sog‘liqning qisqa muddatli buzilishisiz.',
      ],
      [
        'Sud amaliyoti',
        'Bu bo‘limda Oliy sud Plenumining zaruriy mudofaa bo‘yicha qaroridan tegishli bandlar lex.uz matni asosida beriladi.',
      ],
    ],
    cold: [
      [
        'J.E. ombordan qochib chiqib keta olardi. Bu uning mudofaa huquqiga ta’sir qiladimi?',
        'Yo‘q. JK 37-m. 3-q.: yordam so‘rash yoki tajovuzdan boshqa yo‘l bilan qutulish imkoniyati bor-yo‘qligidan qat’i nazar, zaruriy mudofaa huquqi shaxsga tegishli.',
      ],
      [
        'Agar 2-zarba R.X. quvurni tashlab qochayotganda berilganda, malaka qanday o‘zgaradi?',
        'Tajovuz tugagan — mudofaa holati yo‘q. Zarba qasosga aylanadi va javobgarlik umumiy asoslarda: qasddan badanga og‘ir shikast yetkazish (JK 104-m.).',
      ],
      [
        'Zaruriy mudofaa oxirgi zaruratdan (JK 38-m.) nimasi bilan farq qiladi?',
        'Mudofaada zarar tajovuzchining o‘ziga yetkaziladi. Oxirgi zaruratda zarar uchinchi shaxslar manfaatiga yetkaziladi va u oldi olingan zarardan kamroq bo‘lishi shart.',
      ],
    ],
  },
};
const KS3 = { d: 'n', alt: {}, read: {}, cold: {}, focus: 0 };
const words3 = s => s.split(/\s+/).length,
  mins3 = s => Math.max(1, Math.round(words3(s) / 180));
function kzHead(k, K) {
  const t = TPK[`${K.fan}-${K.t}`];
  return (
    `<nav class="bc3"><a href="#/kazus">Kazuslar</a><span>/</span><a href="#/fanlar/${K.fan}" data-df="${K.fan}">${esc(K.fanN)}</a><span>/</span><b>${esc(K.mavzu)}</b></nav>` +
    `<header class="kh3"><h1>${esc(K.title)}</h1><p>${esc(K.cite)} · ${K.min} daqiqa</p><div class="dp3" role="tablist" aria-label="O‘qish chuqurligi">${[
      ['q', '1 daqiqa'],
      ['n', 'Oddiy'],
      ['d', 'Chuqur o‘qish'],
    ]
      .map(
        ([v, n]) =>
          `<button role="tab" aria-selected="${KS3.d === v}" data-kd3="${v}">${n}${v === 'd' && !prem3() ? ic2(I3.lock, 13) : ''}</button>`,
      )
      .join('')}</div>` +
    `<span class="kb3x">${t ? `<a class="bn3 bg3 bs3" href="#/fanlar/${t.fan}/${t.k}">Mavzu mashqlari ${ic2(I3.go, 15)}</a>` : ''}<a class="bn3 bg3 bs3" href="#/yozma/${k}">Yozma javob ${ic2(I3.doc, 15)}</a></span></header>`
  );
}
const kzOpen3 = new Set(); // 14.11: yechim talaba o'ylagandan keyin ochiladi (24-poll 9)
const snap3 = K => {
  const k = location.hash.split('/')[2] || '',
    op = kzOpen3.has(k),
    L = K.snap.filter(([h]) => op || !/^(Yechim|Qoida)/.test(h));
  return `<div class="sn3">${L.map(([h, p]) => `<div><b>${h}</b><p>${esc(p)}</p></div>`).join('')}</div>${op ? '' : `<button class="pill" data-kyo3="${esc(k)}">Javobim tayyor — yechimni ko‘rish</button>`}`;
};
document.addEventListener('click', e => {
  const t = e.target.closest('[data-kyo3]');
  if (!t) return;
  kzOpen3.add(t.dataset.kyo3);
  kzRe();
});
function norm3(K) {
  const op = kzOpen3.has(location.hash.split('/')[2] || '');
  return K.sec
    .map((s, i) => {
      if (!op && /^(Tahlil|Xulosa)/.test(s.h)) return '';
      const m = KS3.alt[i] || 't',
        L = [
          ['t', 'Asl'],
          ['s', 'Soddalashtir'],
          ['q', 'Qisqartir'],
          ['d', 'Chuqurroq'],
        ];
      return `<section class="ks3"><div class="kt3"><h2>${s.h}</h2><div class="al3">${L.map(([v, n]) => `<button aria-pressed="${m === v}" data-ka3="${i}:${v}">${n}</button>`).join('')}</div></div><p class="rd3">${esc(s[m])}</p></section>`;
    })
    .join('');
}
function deep3(K) {
  if (!prem3())
    return `<div class="lk3">${ic2(I3.lock, 22)}<b>Chuqur o‘qish — Premium</b><p>To‘liq ish materiali: video bayonnomasi, ko‘rsatmalar, ekspertiza va sud amaliyoti — bo‘limlarga bo‘lingan, o‘qish vaqti va belgilar bilan.</p>${bt3('#/narx', 'Narxlarni ko‘rish')}<ul>${K.deep.map(([h, t]) => `<li>${h}<small>${words3(t)} so‘z · ${mins3(t)} daq</small></li>`).join('')}</ul></div>`;
  const n = K.deep.filter((_, i) => KS3.read[i]).length;
  return (
    `<div class="dt3"><span>${n}/${K.deep.length} bo‘lim o‘qildi</span><i><i style="width:${Math.round((n / K.deep.length) * 100)}%"></i></i><button aria-pressed="${!!KS3.focus}" data-kf3>${ic2(I3.eye, 15)}Fokus</button></div>` +
    K.deep
      .map(
        ([h, t], i) =>
          `<section class="ks3 dpx${KS3.read[i] ? ' rd' : ''}"><div class="kt3"><h2>${h}</h2><small>${words3(t)} so‘z · ${mins3(t)} daq</small><button aria-pressed="${!!KS3.read[i]}" data-kr3="${i}">${KS3.read[i] ? 'O‘qildi ✓' : 'O‘qildi deb belgilash'}</button></div><p class="rd3">${esc(t)}</p></section>`,
      )
      .join('')
  );
}
function cold3(K) {
  return `<section class="cc3"><div class="kt3"><h2>Seminarga tayyorlan</h2><small>Ustoz so‘raydigan 3 savol</small></div>${K.cold.map(([q, a], i) => `<div class="cq3${KS3.cold[i] ? ' op' : ''}"><b>${i + 1}</b><p>${esc(q)}</p>${KS3.cold[i] ? `<div class="ca3">${XD('togri', 48)}<p>${esc(a)}</p></div>` : `<button class="bn3 bg3 bs3" data-kc3="${i}">Javobni ko‘rsat</button>`}</div>`).join('')}</section>`;
}
function kazus3(k) {
  const K = KZ3[k];
  if (!K) return `<div class="v3 kz3"><p>Kazus topilmadi. <a href="#/kazus">Ro‘yxatga qaytish</a></p></div>`;
  const body = KS3.d === 'q' ? snap3(K) : KS3.d === 'n' ? snap3(K) + norm3(K) : deep3(K);
  return `<div class="v3 kz3${KS3.focus && KS3.d === 'd' ? ' fc3' : ''}" data-kz3="${k}">${kzHead(k, K)}<div class="kb3">${body}</div>${cold3(K)}</div>`;
}
function kzList3() {
  return `<div class="v3 kz3">${sh3('Kazuslar', 'Real holat — aniq qoida', 'Fan va mavzu bo‘yicha kazuslar. Har birida qisqacha, to‘liq tahlil va seminar savollari.')}<div class="kl3">${Object.entries(
    KZ3,
  )
    .map(
      ([k, K]) =>
        `<a class="kc3${window.R17?.k[k] ? ' im17' : ''}" href="#/kazus/${k}">${window.R17?.k[k] ? `<i style="--im:${R17.im('k-' + k)}"></i>` : ''}<small>${esc(K.fanN)} · ${esc(K.mavzu)}</small><b>${esc(K.title)}</b><p>${esc(K.snap[1][1])}</p><span>${K.min} daqiqa · ${esc(K.cite)}</span></a>`,
    )
    .join('')}</div><p class="nt3">${Object.keys(KZ3).length} ta kazus, har fandan.</p></div>`;
}
V.kazus = a => (a?.[1] ? kazus3(a[1]) : kzList3());
function kzRe() {
  const w = document.querySelector('[data-kz3]');
  if (w) w.outerHTML = kazus3(w.dataset.kz3);
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-kd3],[data-ka3],[data-kr3],[data-kc3],[data-kf3]');
  if (!t) return;
  const d = t.dataset;
  if (d.kd3) KS3.d = d.kd3;
  else if (d.ka3) {
    const [i, v] = d.ka3.split(':');
    KS3.alt[i] = v;
  } else if (d.kr3 != null) KS3.read[d.kr3] = !KS3.read[d.kr3];
  else if (d.kc3 != null) KS3.cold[d.kc3] = 1;
  else KS3.focus = !KS3.focus;
  kzRe();
});
