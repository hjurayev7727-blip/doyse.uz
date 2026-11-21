/* ---------- v8 (QARORLAR-SAYT-v2 218–243): suzuvchi kapsula menyu, shisha uslub, qidiruv faqat tugma, reyting podiumi, profil nishonlari. ---------- */
var DF = ''; // Doyselar: tanlangan fan
var NAV8 = [
  ['home', '#/', 'Bosh', 'home'],
  ['dars', '#/dars', 'Dars', 'folder'],
  ['kurs', '#/kurs', 'Kurs', 'cap'],
  ['aplus', '#/aplus', 'A+', 'star'],
  ['profil', '#/profil', 'Profil', 'user'],
];
LU.plus = '<path d="M12 5v14M5 12h14"/>';
LU.home = '<path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>';
LU.user = '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>';
LU.chev = '<path d="m9 6 6 6-6 6"/>';
/* menyu: tepada suzuvchi kapsula (242) — sarlavha qatoriga bir marta qo'yiladi; skrollda yashirinadi */
var _sh8 = shell;
shell = function () {
  _sh8();
  var tb = document.querySelector('header.tb');
  if (!tb || tb.querySelector('.nav8')) return;
  tb.insertAdjacentHTML(
    'afterbegin',
    '<a class="brand8" href="#/" aria-label="Doyse"><svg class="lg18" width="30" height="26" viewBox="0 0 58 50" aria-hidden="true"><path d="M2 8a6 6 0 0 1 6-6h14l6 6h22a6 6 0 0 1 6 6v28a6 6 0 0 1-6 6H8a6 6 0 0 1-6-6z" fill="#F5B400"/><path d="M2 18h54" stroke="#D99A00" stroke-width="3"/></svg><span class="wm18">Doyse AI</span></a><nav class="nav8" aria-label="Asosiy menyu">' +
      NAV8.filter(function (n) {
        return n[0] !== 'profil';
      })
        .map(function (n) {
          return '<a data-nav="' + n[0] + '" href="' + n[1] + '">' + n[2] + '</a>';
        })
        .join('') +
      '</nav>',
  );
  var r = $('tbr');
  r.insertAdjacentHTML(
    'beforebegin',
    '<button class="srch8" data-srch aria-label="Qidirish (⌘K)">' + lu('search', 18) + '</button>',
  );
};
var Y8 = 0;
addEventListener(
  'scroll',
  function () {
    var y = scrollY,
      h = document.documentElement;
    h.classList.toggle('nav-up', y > Y8 && y > 120);
    h.classList.toggle('nav-sc', y > 8);
    Y8 = y;
  },
  { passive: true },
);
/* qidiruv: tugma → shisha oyna (241) */
document.addEventListener(
  'click',
  function (e) {
    var b = e.target.closest('[data-srch]');
    if (b) {
      e.stopPropagation();
      document.documentElement.classList.add('srch-on');
      setTimeout(function () {
        var q = $('q');
        q && q.focus();
      }, 30);
      return;
    }
    if (document.documentElement.classList.contains('srch-on') && !e.target.closest('.gs,.sres,#q'))
      document.documentElement.classList.remove('srch-on');
  },
  true,
);
document.addEventListener('keydown', function (e) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() == 'k') {
    e.preventDefault();
    document.documentElement.classList.add('srch-on');
    var q = $('q');
    q && q.focus();
  }
  if (e.key == 'Escape') document.documentElement.classList.remove('srch-on');
});
/* route: menyuning faol bandi — Dars (fanlar, mashqlar, seminar, ustoz vositalari, A+ Dars), Kurs (Akademiya), A+, Profil */
var _rt8 = route;
route = function () {
  _rt8.apply(this, arguments);
  var k = document.documentElement.dataset.r;
  var m =
    {
      doyse: 'dars',
      darslar: 'dars',
      kashf: 'dars',
      o: 'dars',
      u: 'dars',
      hj: 'dars',
      fanlar: 'dars',
      seminar: 'dars',
      sinf: 'dars',
      live: 'dars',
      pult: 'dars',
      yarat: 'dars',
      creator: 'dars',
      my: 'dars',
      daraja: 'dars',
      akademiya: 'kurs',
      reyting: 'profil',
      admin: 'profil',
    }[k] || k;
  if (m === 'aplus' && /^#\/aplus\/dars/.test(location.hash)) m = 'dars';
  [].forEach.call(document.querySelectorAll('.nav8 a,.bt a'), function (a) {
    a.classList.toggle('on', a.dataset.nav == m);
  });
};
/* ---------- Doyselar (219, 220, 229, 232, 237) ---------- */
function tpProg(t) {
  var done = t.games.filter(function (g) {
    return MYRES[g.id];
  }).length;
  return [done, t.games.length];
}
document.addEventListener(
  'click',
  function (e) {
    var b = e.target.closest('[data-df]');
    if (!b) return;
    e.stopPropagation();
    DF = b.dataset.df;
    route();
  },
  true,
);
var _dl8 = V.darslar;
V.darslar = function (a) {
  return a && a[1] == 'm' && a[2] ? _dl8(a) : V.doyse(a);
};

/* Profil: Creator studiyasi havolasi (250) */
/* ---------- 09.11 (251–258): rollar = nishonlar; ro'yxatsiz fan tanlash ---------- */
